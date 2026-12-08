import { describe, expect } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { setStubRun, registerTmuxTest } from "./testTmuxLibHelpersA.ts";
import { getCaptureStreams, installTestHooks } from "./testTmuxLibHelpersC.ts";

function assert_tmux_newSession_invokes_tmux_new_session_with_dash_d_dash_s_and_session_name(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    tmux_lib.tmux_newSession("mysess");
    expect(calls).toEqual([["tmux", "new-session", "-d", "-s", "mysess"]]);
}

function assert_tmux_newSession_returns_zero_on_success(): void {
    setStubRun(0);
    expect(tmux_lib.tmux_newSession("ok")).toBe(0);
}

function assert_tmux_newSession_returns_nonzero_and_logs_caller_when_creation_fails(): void {
    setStubRun(1, "", "duplicate session: dup");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    function executeNewSessionAsCaller(): number {
        const callerRc: number = tmux_lib.tmux_newSession("dup");
        return callerRc;
    }
    const rc: number = executeNewSessionAsCaller();
    const err: string = streams.err();
    expect(rc).toBe(1);
    expect(err).toContain("executeNewSessionAsCaller");
    expect(err).toContain("tmux new-session -d -s dup");
    expect(err).toContain("duplicate session: dup");
}

function assert_tmux_newSession_passes_extra_args_through_to_tmux_after_session_name(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    tmux_lib.tmux_newSession("s1", "-n", "win", "-c", "/tmp", "bash");
    expect(calls).toEqual([["tmux", "new-session", "-d", "-s", "s1", "-n", "win", "-c", "/tmp", "bash"]]);
}

function assert_tmux_newPane_invokes_tmux_split_window_with_dash_t_target(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    tmux_lib.tmux_newPane("sess:0.0");
    expect(calls).toEqual([["tmux", "split-window", "-t", "sess:0.0"]]);
}

function assert_tmux_newPane_returns_zero_on_success(): void {
    setStubRun(0);
    expect(tmux_lib.tmux_newPane("sess:0.0")).toBe(0);
}

function assert_tmux_newPane_returns_nonzero_and_logs_caller_when_split_fails(): void {
    setStubRun(1, "", "can't find pane");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    function executeNewPaneAsCaller(): number {
        const callerRc: number = tmux_lib.tmux_newPane("nope:0.0");
        return callerRc;
    }
    const rc: number = executeNewPaneAsCaller();
    const err: string = streams.err();
    expect(rc).toBe(1);
    expect(err).toContain("executeNewPaneAsCaller");
    expect(err).toContain("can't find pane");
}

function assert_tmux_newPane_passes_extra_args_through_after_target(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    tmux_lib.tmux_newPane("sess:0.0", "-c", "/tmp", "-P", "-F", "#{pane_id}", "bash");
    expect(calls).toEqual([["tmux", "split-window", "-t", "sess:0.0", "-c", "/tmp", "-P", "-F", "#{pane_id}", "bash"]]);
}

function assert_tmux_newPane_prints_stdout_to_caller_on_success(): void {
    setStubRun(0, "%42\n");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    const rc: number = tmux_lib.tmux_newPane("sess:0.0", "-P", "-F", "#{pane_id}");
    const out: string = streams.out();
    expect(rc).toBe(0);
    expect(out).toBe("%42\n");
}

function assert_tmux_newWindow_invokes_tmux_new_window_with_dash_t_session_and_dash_n_window(): void {
    const calls: string[][] = [];
    setStubRun(0, "$7 mysess\n", "", calls);
    tmux_lib.tmux_newWindow("mysess", "mywin");
    expect(calls).toEqual([
        ["tmux", "list-sessions", "-F", "#{session_id} #{session_name}"],
        ["tmux", "new-window", "-t", "$7:", "-n", "mywin"],
    ]);
}

function assert_tmux_newWindow_returns_zero_on_success(): void {
    setStubRun(0);
    expect(tmux_lib.tmux_newWindow("s", "w")).toBe(0);
}

function assert_tmux_newWindow_returns_nonzero_and_logs_caller_when_creation_fails(): void {
    setStubRun(2, "", "duplicate window");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    function executeNewWindowAsCaller(): number {
        const callerRc: number = tmux_lib.tmux_newWindow("s", "w");
        return callerRc;
    }
    const rc: number = executeNewWindowAsCaller();
    const err: string = streams.err();
    expect(rc).toBe(2);
    expect(err).toContain("[executeNewWindowAsCaller]");
    expect(err).toContain("duplicate window");
}

function assert_tmux_newWindow_passes_extra_args_through_after_window_name(): void {
    const calls: string[][] = [];
    setStubRun(0, "$7 s\n", "", calls);
    tmux_lib.tmux_newWindow("s", "w", "-c", "/tmp", "echo hi");
    expect(calls).toEqual([
        ["tmux", "list-sessions", "-F", "#{session_id} #{session_name}"],
        ["tmux", "new-window", "-t", "$7:", "-n", "w", "-c", "/tmp", "echo hi"],
    ]);
}

function registerNewSessionTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_newSession_invokes_tmux_new_session_with_dash_d_dash_s_and_session_name", assert_tmux_newSession_invokes_tmux_new_session_with_dash_d_dash_s_and_session_name);
    registerTmuxTest("test_tmux_newSession_returns_zero_on_success", assert_tmux_newSession_returns_zero_on_success);
    registerTmuxTest("test_tmux_newSession_returns_nonzero_and_logs_caller_when_creation_fails", assert_tmux_newSession_returns_nonzero_and_logs_caller_when_creation_fails);
    registerTmuxTest("test_tmux_newSession_passes_extra_args_through_to_tmux_after_session_name", assert_tmux_newSession_passes_extra_args_through_to_tmux_after_session_name);
}

function registerNewPaneTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_newPane_invokes_tmux_split_window_with_dash_t_target", assert_tmux_newPane_invokes_tmux_split_window_with_dash_t_target);
    registerTmuxTest("test_tmux_newPane_returns_zero_on_success", assert_tmux_newPane_returns_zero_on_success);
    registerTmuxTest("test_tmux_newPane_returns_nonzero_and_logs_caller_when_split_fails", assert_tmux_newPane_returns_nonzero_and_logs_caller_when_split_fails);
    registerTmuxTest("test_tmux_newPane_passes_extra_args_through_after_target", assert_tmux_newPane_passes_extra_args_through_after_target);
    registerTmuxTest("test_tmux_newPane_prints_stdout_to_caller_on_success", assert_tmux_newPane_prints_stdout_to_caller_on_success);
}

function registerNewWindowTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_newWindow_invokes_tmux_new_window_with_dash_t_session_and_dash_n_window", assert_tmux_newWindow_invokes_tmux_new_window_with_dash_t_session_and_dash_n_window);
    registerTmuxTest("test_tmux_newWindow_returns_zero_on_success", assert_tmux_newWindow_returns_zero_on_success);
    registerTmuxTest("test_tmux_newWindow_returns_nonzero_and_logs_caller_when_creation_fails", assert_tmux_newWindow_returns_nonzero_and_logs_caller_when_creation_fails);
    registerTmuxTest("test_tmux_newWindow_passes_extra_args_through_after_window_name", assert_tmux_newWindow_passes_extra_args_through_after_window_name);
}

describe("tmux_newSession", registerNewSessionTests);
describe("tmux_newPane", registerNewPaneTests);
describe("tmux_newWindow", registerNewWindowTests);
