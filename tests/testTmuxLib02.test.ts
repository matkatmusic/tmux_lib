import { describe, expect, spyOn } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { buildIter, test } from "./testTmuxLibHelpersA.ts";
import { getCaptureStreams, buildPyLambda, installTestHooks } from "./testTmuxLibHelpersC.ts";

function waitWithoutSleeping(_s: number): void {}

function isInputBoxEmpty(_p: string): boolean {
    return false;
}

function sendKeysReturnsZero(_p: string, _t: string): number {
    return 0;
}

function sendCtrlCReturnsZero(_p: string): number {
    return 0;
}

function sendAndSubmitReturnsZero(_p: string, _t: string): number {
    return 0;
}

function sendAndSubmitReturnsTwo(_p: string, _t: string): number {
    return 2;
}

function getPromptWithContent(_p: string, _s?: number): string {
    return "some output\n❯ Write a file called parser.py\n───\n";
}

function getEmptyPrompt(_p: string, _s?: number): string {
    return "✳ Percolating…\n❯ \n───\n";
}

function getBusyScreen(_p: string, _s?: number): string {
    return "busy";
}

function getCtrlCScreen(_p: string, _s?: number): string {
    return "Ctrl-C";
}

function getCtrlCDoneScreen(_p: string, _s?: number): string {
    return "Ctrl-C done";
}

function installEventRecordingStubs(events: (string | [string, number])[]): void {
    function collectSendKeysEvent(_p: string, _t: string): number {
        events.push("sendKeys");
        return 0;
    }
    function collectSendEnterEvent(_p: string): number {
        events.push("sendEnter");
        return 0;
    }
    spyOn(tmux_lib, "tmux_sendKeys").mockImplementation(buildPyLambda(2, 2, collectSendKeysEvent));
    spyOn(tmux_lib, "tmux_sendEnter").mockImplementation(buildPyLambda(1, 1, collectSendEnterEvent));
}

function installSleepRecordingStub(events: (string | [string, number])[]): void {
    function collectSleepEvent(s: number): void {
        events.push(["sleep", s]);
    }
    spyOn(tmux_lib, "sleep").mockImplementation(buildPyLambda(1, 1, collectSleepEvent));
}

function installEnterCollectingStubs(enterCalls: string[]): void {
    function collectSendEnterCall(p: string): number {
        enterCalls.push(p);
        return 0;
    }
    spyOn(tmux_lib, "tmux_sendKeys").mockImplementation(buildPyLambda(2, 2, sendKeysReturnsZero));
    spyOn(tmux_lib, "tmux_sendEnter").mockImplementation(buildPyLambda(1, 1, collectSendEnterCall));
}

function installCancelRecordingStubs(ctrlcCalls: string[], submitCalls: string[][]): void {
    function collectSendCtrlCCall(p: string): number {
        ctrlcCalls.push(p);
        return 0;
    }
    function collectSendAndSubmitCall(p: string, t: string): number {
        submitCalls.push([p, t]);
        return 0;
    }
    spyOn(tmux_lib, "tmux_sendCtrlC").mockImplementation(buildPyLambda(1, 1, collectSendCtrlCCall));
    spyOn(tmux_lib, "tmux_sendAndSubmit").mockImplementation(buildPyLambda(2, 2, collectSendAndSubmitCall));
    spyOn(tmux_lib, "sleep").mockImplementation(buildPyLambda(1, 1, waitWithoutSleeping));
}

function assert_tmux_sendAndSubmit_sleeps_between_sendKeys_and_sendEnter(): void {
    const events: (string | [string, number])[] = [];
    installEventRecordingStubs(events);
    installSleepRecordingStub(events);
    spyOn(tmux_lib, "tmux_inputBoxHoldsText").mockImplementation(buildPyLambda(1, 1, isInputBoxEmpty));
    tmux_lib.tmux_sendAndSubmit("p", "x");
    expect(events).toEqual(["sendKeys", ["sleep", 0.5], "sendEnter", ["sleep", 1.0]]);
}

function assert_tmux_inputBoxHoldsText_true_when_prompt_line_has_content(): void {
    spyOn(tmux_lib, "tmux_capturePane").mockImplementation(buildPyLambda(1, 2, getPromptWithContent));
    expect(tmux_lib.tmux_inputBoxHoldsText("p")).toBe(true);
}

function assert_tmux_inputBoxHoldsText_false_when_prompt_line_empty(): void {
    spyOn(tmux_lib, "tmux_capturePane").mockImplementation(buildPyLambda(1, 2, getEmptyPrompt));
    expect(tmux_lib.tmux_inputBoxHoldsText("p")).toBe(false);
}

function assert_tmux_sendAndSubmit_resends_enter_while_input_box_holds_text(): void {
    const enter_calls: string[] = [];
    installEnterCollectingStubs(enter_calls);
    spyOn(tmux_lib, "sleep").mockImplementation(buildPyLambda(1, 1, waitWithoutSleeping));
    const holds: () => boolean = buildIter([true, true, false]);
    spyOn(tmux_lib, "tmux_inputBoxHoldsText").mockImplementation(buildPyLambda(1, 1, holds));
    const rc: number = tmux_lib.tmux_sendAndSubmit("p", "x");
    expect(rc).toBe(0);
    expect(enter_calls).toEqual(["p", "p", "p"]);
}

function assert_tmux_cancelAndSend_stops_retrying_once_marker_seen(): void {
    const cap_iter: () => string = buildIter(["nothing yet", "interrupted by Ctrl-C now"]);
    const ctrlc_calls: string[] = [];
    const submit_calls: string[][] = [];
    installCancelRecordingStubs(ctrlc_calls, submit_calls);
    spyOn(tmux_lib, "tmux_capturePane").mockImplementation(buildPyLambda(1, 2, cap_iter));
    const rc: number = tmux_lib.tmux_cancelAndSend("pane0", "echo replaced", "work-1");
    expect(rc).toBe(0);
    expect(ctrlc_calls).toEqual(["pane0", "pane0"]);
    expect(submit_calls).toEqual([["pane0", "echo replaced"]]);
}

function assert_tmux_cancelAndSend_caps_at_five_attempts_and_still_submits(): void {
    const ctrlc_calls: string[] = [];
    const submit_calls: string[][] = [];
    installCancelRecordingStubs(ctrlc_calls, submit_calls);
    spyOn(tmux_lib, "tmux_capturePane").mockImplementation(buildPyLambda(1, 2, getBusyScreen));
    const rc: number = tmux_lib.tmux_cancelAndSend("p", "cmd");
    expect(rc).toBe(0);
    expect(ctrlc_calls.length).toBe(5);
    expect(submit_calls).toEqual([["p", "cmd"]]);
}

function assert_tmux_cancelAndSend_returns_rc_from_final_send(): void {
    spyOn(tmux_lib, "tmux_sendCtrlC").mockImplementation(buildPyLambda(1, 1, sendCtrlCReturnsZero));
    spyOn(tmux_lib, "tmux_capturePane").mockImplementation(buildPyLambda(1, 2, getCtrlCScreen));
    spyOn(tmux_lib, "tmux_sendAndSubmit").mockImplementation(buildPyLambda(2, 2, sendAndSubmitReturnsTwo));
    spyOn(tmux_lib, "sleep").mockImplementation(buildPyLambda(1, 1, waitWithoutSleeping));
    expect(tmux_lib.tmux_cancelAndSend("p", "x")).toBe(2);
}

function assert_tmux_cancelAndSend_logs_label_when_retry_needed(): void {
    const cap_iter: () => string = buildIter(["", "Ctrl-C"]);
    spyOn(tmux_lib, "tmux_sendCtrlC").mockImplementation(buildPyLambda(1, 1, sendCtrlCReturnsZero));
    spyOn(tmux_lib, "tmux_capturePane").mockImplementation(buildPyLambda(1, 2, cap_iter));
    spyOn(tmux_lib, "tmux_sendAndSubmit").mockImplementation(buildPyLambda(2, 2, sendAndSubmitReturnsZero));
    spyOn(tmux_lib, "sleep").mockImplementation(buildPyLambda(1, 1, waitWithoutSleeping));
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    tmux_lib.tmux_cancelAndSend("p", "x", "work-99");
    const out: string = streams.out();
    expect(out).toContain("work-99");
    expect(out).toContain("Ctrl-C");
}

function assert_tmux_cancelAndSend_omits_log_when_first_attempt_succeeds(): void {
    spyOn(tmux_lib, "tmux_sendCtrlC").mockImplementation(buildPyLambda(1, 1, sendCtrlCReturnsZero));
    spyOn(tmux_lib, "tmux_capturePane").mockImplementation(buildPyLambda(1, 2, getCtrlCDoneScreen));
    spyOn(tmux_lib, "tmux_sendAndSubmit").mockImplementation(buildPyLambda(2, 2, sendAndSubmitReturnsZero));
    spyOn(tmux_lib, "sleep").mockImplementation(buildPyLambda(1, 1, waitWithoutSleeping));
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    tmux_lib.tmux_cancelAndSend("p", "x", "work-42");
    const out: string = streams.out();
    expect(out).not.toContain("work-42");
}

function registerSendAndSubmitTests(): void {
    installTestHooks();
    test("test_tmux_sendAndSubmit_sleeps_between_sendKeys_and_sendEnter", assert_tmux_sendAndSubmit_sleeps_between_sendKeys_and_sendEnter);
    test("test_tmux_inputBoxHoldsText_true_when_prompt_line_has_content", assert_tmux_inputBoxHoldsText_true_when_prompt_line_has_content);
    test("test_tmux_inputBoxHoldsText_false_when_prompt_line_empty", assert_tmux_inputBoxHoldsText_false_when_prompt_line_empty);
    test("test_tmux_sendAndSubmit_resends_enter_while_input_box_holds_text", assert_tmux_sendAndSubmit_resends_enter_while_input_box_holds_text);
}

function registerCancelAndSendTests(): void {
    installTestHooks();
    test("test_tmux_cancelAndSend_stops_retrying_once_marker_seen", assert_tmux_cancelAndSend_stops_retrying_once_marker_seen);
    test("test_tmux_cancelAndSend_caps_at_five_attempts_and_still_submits", assert_tmux_cancelAndSend_caps_at_five_attempts_and_still_submits);
    test("test_tmux_cancelAndSend_returns_rc_from_final_send", assert_tmux_cancelAndSend_returns_rc_from_final_send);
    test("test_tmux_cancelAndSend_logs_label_when_retry_needed", assert_tmux_cancelAndSend_logs_label_when_retry_needed);
    test("test_tmux_cancelAndSend_omits_log_when_first_attempt_succeeds", assert_tmux_cancelAndSend_omits_log_when_first_attempt_succeeds);
}

describe("tmux_sendAndSubmit and tmux_inputBoxHoldsText", registerSendAndSubmitTests);
describe("tmux_cancelAndSend", registerCancelAndSendTests);
