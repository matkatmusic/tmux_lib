import { describe, expect } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { setStubRun, registerTmuxTest } from "./testTmuxLibHelpersA.ts";
import { getCaptureStreams, installTestHooks } from "./testTmuxLibHelpersC.ts";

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

function registerSendKeysTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_sendKeys_invokes_tmux_send_keys_with_dash_t_target_then_text", assert_tmux_sendKeys_invokes_tmux_send_keys_with_dash_t_target_then_text);
    registerTmuxTest("test_tmux_sendKeys_returns_zero_on_success", assert_tmux_sendKeys_returns_zero_on_success);
    registerTmuxTest("test_tmux_sendKeys_returns_nonzero_and_logs_caller_when_target_missing", assert_tmux_sendKeys_returns_nonzero_and_logs_caller_when_target_missing);
    registerTmuxTest("test_tmux_sendKeys_passes_text_with_special_chars_unchanged", assert_tmux_sendKeys_passes_text_with_special_chars_unchanged);
}

function registerSendEnterTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_sendEnter_invokes_tmux_send_keys_with_dash_t_target_and_literal_Enter_token", assert_tmux_sendEnter_invokes_tmux_send_keys_with_dash_t_target_and_literal_Enter_token);
    registerTmuxTest("test_tmux_sendEnter_returns_zero_on_success", assert_tmux_sendEnter_returns_zero_on_success);
    registerTmuxTest("test_tmux_sendEnter_returns_nonzero_and_logs_caller_when_target_missing", assert_tmux_sendEnter_returns_nonzero_and_logs_caller_when_target_missing);
}

function registerSendCtrlCTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_sendCtrlC_invokes_tmux_send_keys_with_dash_t_target_and_literal_C_dash_c_token", assert_tmux_sendCtrlC_invokes_tmux_send_keys_with_dash_t_target_and_literal_C_dash_c_token);
    registerTmuxTest("test_tmux_sendCtrlC_returns_zero_on_success", assert_tmux_sendCtrlC_returns_zero_on_success);
    registerTmuxTest("test_tmux_sendCtrlC_returns_nonzero_and_logs_caller_when_target_missing", assert_tmux_sendCtrlC_returns_nonzero_and_logs_caller_when_target_missing);
}

describe("tmux_sendKeys", registerSendKeysTests);
describe("tmux_sendEnter", registerSendEnterTests);
describe("tmux_sendCtrlC", registerSendCtrlCTests);
