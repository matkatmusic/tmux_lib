import { describe, expect, spyOn } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { buildIter, registerTmuxTest } from "./testTmuxLibHelpersA.ts";
import { buildPyLambda, installTestHooks } from "./testTmuxLibHelpersC.ts";

function waitWithoutSleeping(_s: number): void {}

function isInputBoxEmpty(_p: string): boolean {
    return false;
}

function sendKeysReturnsZero(_p: string, _t: string): number {
    return 0;
}

function getPromptWithContent(_p: string, _s?: number): string {
    return "some output\n❯ Write a file called parser.py\n───\n";
}

function getEmptyPrompt(_p: string, _s?: number): string {
    return "✳ Percolating…\n❯ \n───\n";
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

function registerSendAndSubmitTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_sendAndSubmit_sleeps_between_sendKeys_and_sendEnter", assert_tmux_sendAndSubmit_sleeps_between_sendKeys_and_sendEnter);
    registerTmuxTest("test_tmux_inputBoxHoldsText_true_when_prompt_line_has_content", assert_tmux_inputBoxHoldsText_true_when_prompt_line_has_content);
    registerTmuxTest("test_tmux_inputBoxHoldsText_false_when_prompt_line_empty", assert_tmux_inputBoxHoldsText_false_when_prompt_line_empty);
    registerTmuxTest("test_tmux_sendAndSubmit_resends_enter_while_input_box_holds_text", assert_tmux_sendAndSubmit_resends_enter_while_input_box_holds_text);
}

describe("tmux_sendAndSubmit and tmux_inputBoxHoldsText", registerSendAndSubmitTests);
