import { describe, expect, spyOn } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { buildIter, registerTmuxTest } from "./testTmuxLibHelpersA.ts";
import { getCaptureStreams, buildPyLambda, installTestHooks } from "./testTmuxLibHelpersC.ts";

function waitWithoutSleeping(_s: number): void {}

function sendCtrlCReturnsZero(_p: string): number {
    return 0;
}

function sendAndSubmitReturnsZero(_p: string, _t: string): number {
    return 0;
}

function sendAndSubmitReturnsTwo(_p: string, _t: string): number {
    return 2;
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

function registerCancelAndSendTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_cancelAndSend_stops_retrying_once_marker_seen", assert_tmux_cancelAndSend_stops_retrying_once_marker_seen);
    registerTmuxTest("test_tmux_cancelAndSend_caps_at_five_attempts_and_still_submits", assert_tmux_cancelAndSend_caps_at_five_attempts_and_still_submits);
    registerTmuxTest("test_tmux_cancelAndSend_returns_rc_from_final_send", assert_tmux_cancelAndSend_returns_rc_from_final_send);
    registerTmuxTest("test_tmux_cancelAndSend_logs_label_when_retry_needed", assert_tmux_cancelAndSend_logs_label_when_retry_needed);
    registerTmuxTest("test_tmux_cancelAndSend_omits_log_when_first_attempt_succeeds", assert_tmux_cancelAndSend_omits_log_when_first_attempt_succeeds);
}

describe("tmux_cancelAndSend", registerCancelAndSendTests);
