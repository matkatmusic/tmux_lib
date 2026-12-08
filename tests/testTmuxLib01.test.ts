import { describe, expect, spyOn } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { setStubRun, test } from "./testTmuxLibHelpersA.ts";
import { getCaptureStreams, buildPyLambda, installTestHooks } from "./testTmuxLibHelpersC.ts";

function waitWithoutSleeping(_s: number): void {}

function isInputBoxEmpty(_p: string): boolean {
    return false;
}

function sendKeysReturnsZero(_p: string, _t: string): number {
    return 0;
}

function sendKeysReturnsSeven(_p: string, _t: string): number {
    return 7;
}

function sendEnterReturnsZero(_p: string): number {
    return 0;
}

function sendEnterReturnsThree(_p: string): number {
    return 3;
}

function installSleepAndInputBoxStubs(): void {
    spyOn(tmux_lib, "sleep").mockImplementation(buildPyLambda(1, 1, waitWithoutSleeping));
    spyOn(tmux_lib, "tmux_inputBoxHoldsText").mockImplementation(buildPyLambda(1, 1, isInputBoxEmpty));
}

function installRecordingSendStubs(calls: string[][]): void {
    function collectSendKeysCall(p: string, t: string): number {
        calls.push(["sendKeys", p, t]);
        return 0;
    }
    function collectSendEnterCall(p: string): number {
        calls.push(["sendEnter", p]);
        return 0;
    }
    spyOn(tmux_lib, "tmux_sendKeys").mockImplementation(buildPyLambda(2, 2, collectSendKeysCall));
    spyOn(tmux_lib, "tmux_sendEnter").mockImplementation(buildPyLambda(1, 1, collectSendEnterCall));
}

function assert_tmux_sendKeys_invokes_tmux_send_keys_with_dash_t_target_then_text(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    tmux_lib.tmux_sendKeys("session:0.1", "ls");
    expect(calls).toEqual([["tmux", "send-keys", "-t", "session:0.1", "ls"]]);
}

function assert_tmux_sendKeys_returns_zero_on_success(): void {
    setStubRun(0);
    expect(tmux_lib.tmux_sendKeys("sess:0", "echo hi")).toBe(0);
}

function assert_tmux_sendKeys_returns_nonzero_and_logs_caller_when_target_missing(): void {
    setStubRun(1, "", "can't find pane: nope");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    let rc: number = -1;
    function execute_tmux_sendKeys_returns_nonzero_and_logs_caller_when_target_missing(): void {
        rc = tmux_lib.tmux_sendKeys("nope", "ls");
    }
    execute_tmux_sendKeys_returns_nonzero_and_logs_caller_when_target_missing();
    const err: string = streams.err();
    expect(rc).toBe(1);
    expect(err).toContain("execute_tmux_sendKeys_returns_nonzero_and_logs_caller_when_target_missing");
    expect(err).toContain("can't find pane: nope");
}

function assert_tmux_sendKeys_passes_text_with_special_chars_unchanged(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    const payload: string = "hello world; echo 'hi'";
    tmux_lib.tmux_sendKeys("s:0.0", payload);
    expect(calls[0]![4]).toBe(payload);
    expect(calls).toEqual([["tmux", "send-keys", "-t", "s:0.0", payload]]);
}

function assert_tmux_sendEnter_invokes_tmux_send_keys_with_dash_t_target_and_literal_Enter_token(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    tmux_lib.tmux_sendEnter("session:0.1");
    expect(calls).toEqual([["tmux", "send-keys", "-t", "session:0.1", "Enter"]]);
}

function assert_tmux_sendEnter_returns_zero_on_success(): void {
    setStubRun(0);
    expect(tmux_lib.tmux_sendEnter("session:0.0")).toBe(0);
}

function assert_tmux_sendEnter_returns_nonzero_and_logs_caller_when_target_missing(): void {
    setStubRun(1, "", "can't find pane");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    let rc: number = -1;
    function execute_outer_caller(): void {
        rc = tmux_lib.tmux_sendEnter("nope:9.9");
    }
    execute_outer_caller();
    const err: string = streams.err();
    expect(rc).toBe(1);
    expect(err).toContain("[execute_outer_caller]");
    expect(err).toContain("tmux send-keys -t nope:9.9 Enter");
    expect(err).toContain("can't find pane");
}

function assert_tmux_sendCtrlC_invokes_tmux_send_keys_with_dash_t_target_and_literal_C_dash_c_token(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    tmux_lib.tmux_sendCtrlC("mySession:0.1");
    expect(calls).toEqual([["tmux", "send-keys", "-t", "mySession:0.1", "C-c"]]);
}

function assert_tmux_sendCtrlC_returns_zero_on_success(): void {
    setStubRun(0);
    expect(tmux_lib.tmux_sendCtrlC("any:0")).toBe(0);
}

function assert_tmux_sendCtrlC_returns_nonzero_and_logs_caller_when_target_missing(): void {
    setStubRun(1, "", "can't find pane: ghost");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    let rc: number = -1;
    function execute_caller_frame_under_test(): void {
        rc = tmux_lib.tmux_sendCtrlC("ghost:0");
    }
    execute_caller_frame_under_test();
    const err: string = streams.err();
    expect(rc).toBe(1);
    expect(err).toContain("execute_caller_frame_under_test");
    expect(err).toContain("tmux send-keys -t ghost:0 C-c");
    expect(err).toContain("can't find pane: ghost");
}

function assert_tmux_sendAndSubmit_calls_sendKeys_then_sendEnter_with_same_target(): void {
    const calls: string[][] = [];
    installRecordingSendStubs(calls);
    installSleepAndInputBoxStubs();
    tmux_lib.tmux_sendAndSubmit("sess:0.1", "hello");
    expect(calls).toEqual([["sendKeys", "sess:0.1", "hello"], ["sendEnter", "sess:0.1"]]);
}

function assert_tmux_sendAndSubmit_returns_zero_when_both_sends_succeed(): void {
    spyOn(tmux_lib, "tmux_sendKeys").mockImplementation(buildPyLambda(2, 2, sendKeysReturnsZero));
    spyOn(tmux_lib, "tmux_sendEnter").mockImplementation(buildPyLambda(1, 1, sendEnterReturnsZero));
    installSleepAndInputBoxStubs();
    expect(tmux_lib.tmux_sendAndSubmit("p", "x")).toBe(0);
}

function assert_tmux_sendAndSubmit_short_circuits_when_sendKeys_fails(): void {
    const enter_calls: string[] = [];
    function collectSendEnterCall(p: string): number {
        enter_calls.push(p);
        return 0;
    }
    spyOn(tmux_lib, "tmux_sendKeys").mockImplementation(buildPyLambda(2, 2, sendKeysReturnsSeven));
    spyOn(tmux_lib, "tmux_sendEnter").mockImplementation(buildPyLambda(1, 1, collectSendEnterCall));
    spyOn(tmux_lib, "sleep").mockImplementation(buildPyLambda(1, 1, waitWithoutSleeping));
    const rc: number = tmux_lib.tmux_sendAndSubmit("p", "x");
    expect(rc).toBe(7);
    expect(enter_calls).toEqual([]);
}

function assert_tmux_sendAndSubmit_returns_sendEnter_rc_when_only_sendEnter_fails(): void {
    spyOn(tmux_lib, "tmux_sendKeys").mockImplementation(buildPyLambda(2, 2, sendKeysReturnsZero));
    spyOn(tmux_lib, "tmux_sendEnter").mockImplementation(buildPyLambda(1, 1, sendEnterReturnsThree));
    installSleepAndInputBoxStubs();
    expect(tmux_lib.tmux_sendAndSubmit("p", "x")).toBe(3);
}

function registerSendKeysTests(): void {
    installTestHooks();
    test("test_tmux_sendKeys_invokes_tmux_send_keys_with_dash_t_target_then_text", assert_tmux_sendKeys_invokes_tmux_send_keys_with_dash_t_target_then_text);
    test("test_tmux_sendKeys_returns_zero_on_success", assert_tmux_sendKeys_returns_zero_on_success);
    test("test_tmux_sendKeys_returns_nonzero_and_logs_caller_when_target_missing", assert_tmux_sendKeys_returns_nonzero_and_logs_caller_when_target_missing);
    test("test_tmux_sendKeys_passes_text_with_special_chars_unchanged", assert_tmux_sendKeys_passes_text_with_special_chars_unchanged);
}

function registerSendEnterTests(): void {
    installTestHooks();
    test("test_tmux_sendEnter_invokes_tmux_send_keys_with_dash_t_target_and_literal_Enter_token", assert_tmux_sendEnter_invokes_tmux_send_keys_with_dash_t_target_and_literal_Enter_token);
    test("test_tmux_sendEnter_returns_zero_on_success", assert_tmux_sendEnter_returns_zero_on_success);
    test("test_tmux_sendEnter_returns_nonzero_and_logs_caller_when_target_missing", assert_tmux_sendEnter_returns_nonzero_and_logs_caller_when_target_missing);
}

function registerSendCtrlCTests(): void {
    installTestHooks();
    test("test_tmux_sendCtrlC_invokes_tmux_send_keys_with_dash_t_target_and_literal_C_dash_c_token", assert_tmux_sendCtrlC_invokes_tmux_send_keys_with_dash_t_target_and_literal_C_dash_c_token);
    test("test_tmux_sendCtrlC_returns_zero_on_success", assert_tmux_sendCtrlC_returns_zero_on_success);
    test("test_tmux_sendCtrlC_returns_nonzero_and_logs_caller_when_target_missing", assert_tmux_sendCtrlC_returns_nonzero_and_logs_caller_when_target_missing);
}

function registerSendAndSubmitTests(): void {
    installTestHooks();
    test("test_tmux_sendAndSubmit_calls_sendKeys_then_sendEnter_with_same_target", assert_tmux_sendAndSubmit_calls_sendKeys_then_sendEnter_with_same_target);
    test("test_tmux_sendAndSubmit_returns_zero_when_both_sends_succeed", assert_tmux_sendAndSubmit_returns_zero_when_both_sends_succeed);
    test("test_tmux_sendAndSubmit_short_circuits_when_sendKeys_fails", assert_tmux_sendAndSubmit_short_circuits_when_sendKeys_fails);
    test("test_tmux_sendAndSubmit_returns_sendEnter_rc_when_only_sendEnter_fails", assert_tmux_sendAndSubmit_returns_sendEnter_rc_when_only_sendEnter_fails);
}

describe("tmux_sendKeys", registerSendKeysTests);
describe("tmux_sendEnter", registerSendEnterTests);
describe("tmux_sendCtrlC", registerSendCtrlCTests);
describe("tmux_sendAndSubmit", registerSendAndSubmitTests);
