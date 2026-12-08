import { describe, expect } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { setStubRun, registerTmuxTest } from "./testTmuxLibHelpersA.ts";
import { getCaptureStreams, installTestHooks } from "./testTmuxLibHelpersC.ts";

function assert_tmux_killSession_invokes_tmux_kill_session_with_dash_t_target(): void {
    const calls: string[][] = [];
    setStubRun(0, "$7 my-sess\n", "", calls);
    tmux_lib.tmux_killSession("my-sess");
    expect(calls).toEqual([
        ["tmux", "list-sessions", "-F", "#{session_id} #{session_name}"],
        ["tmux", "kill-session", "-t", "$7"],
    ]);
}

function assert_tmux_killSession_returns_zero_on_success(): void {
    setStubRun(0);
    expect(tmux_lib.tmux_killSession("any")).toBe(0);
}

function assert_tmux_killSession_returns_nonzero_and_logs_caller_when_kill_fails(): void {
    setStubRun(1, "", "can't find session: ghost");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    function executeKillSessionAsCaller(): number {
        const callerRc: number = tmux_lib.tmux_killSession("ghost");
        return callerRc;
    }
    const rc: number = executeKillSessionAsCaller();
    const err: string = streams.err();
    expect(rc).toBe(1);
    expect(err).toContain("executeKillSessionAsCaller");
    expect(err).toContain("tmux kill-session -t =ghost");
    expect(err).toContain("can't find session: ghost");
}

function assert_tmux_killPane_invokes_tmux_kill_pane_with_dash_t_target(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    tmux_lib.tmux_killPane("session:0.1");
    expect(calls).toEqual([["tmux", "kill-pane", "-t", "session:0.1"]]);
}

function assert_tmux_killPane_returns_zero_on_success(): void {
    setStubRun(0);
    expect(tmux_lib.tmux_killPane("any:0.0")).toBe(0);
}

function assert_tmux_killPane_returns_nonzero_and_logs_caller_when_kill_fails(): void {
    setStubRun(1, "", "can't find pane");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    function executeKillPaneAsCaller(): number {
        const callerRc: number = tmux_lib.tmux_killPane("missing:9.9");
        return callerRc;
    }
    const rc: number = executeKillPaneAsCaller();
    const err: string = streams.err();
    expect(rc).toBe(1);
    expect(err).toContain("[executeKillPaneAsCaller]");
    expect(err).toContain("tmux kill-pane -t missing:9.9");
    expect(err).toContain("can't find pane");
}

function assert_tmux_killWindow_invokes_tmux_kill_window_with_dash_t_target(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    tmux_lib.tmux_killWindow("session:1");
    expect(calls).toEqual([["tmux", "kill-window", "-t", "session:1"]]);
}

function assert_tmux_killWindow_returns_zero_on_success(): void {
    setStubRun(0);
    expect(tmux_lib.tmux_killWindow("session:1")).toBe(0);
}

function assert_tmux_killWindow_returns_nonzero_and_logs_caller_when_window_missing(): void {
    setStubRun(1, "", "can't find window: ghost\n");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    function executeKillWindowAsCaller(): number {
        const callerRc: number = tmux_lib.tmux_killWindow("ghost");
        return callerRc;
    }
    const rc: number = executeKillWindowAsCaller();
    const err: string = streams.err();
    expect(rc).toBe(1);
    expect(err).toContain("executeKillWindowAsCaller");
    expect(err).toContain("tmux kill-window -t ghost");
    expect(err).toContain("can't find window: ghost");
}

function registerKillSessionTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_killSession_invokes_tmux_kill_session_with_dash_t_target", assert_tmux_killSession_invokes_tmux_kill_session_with_dash_t_target);
    registerTmuxTest("test_tmux_killSession_returns_zero_on_success", assert_tmux_killSession_returns_zero_on_success);
    registerTmuxTest("test_tmux_killSession_returns_nonzero_and_logs_caller_when_kill_fails", assert_tmux_killSession_returns_nonzero_and_logs_caller_when_kill_fails);
}

function registerKillPaneTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_killPane_invokes_tmux_kill_pane_with_dash_t_target", assert_tmux_killPane_invokes_tmux_kill_pane_with_dash_t_target);
    registerTmuxTest("test_tmux_killPane_returns_zero_on_success", assert_tmux_killPane_returns_zero_on_success);
    registerTmuxTest("test_tmux_killPane_returns_nonzero_and_logs_caller_when_kill_fails", assert_tmux_killPane_returns_nonzero_and_logs_caller_when_kill_fails);
}

function registerKillWindowTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_killWindow_invokes_tmux_kill_window_with_dash_t_target", assert_tmux_killWindow_invokes_tmux_kill_window_with_dash_t_target);
    registerTmuxTest("test_tmux_killWindow_returns_zero_on_success", assert_tmux_killWindow_returns_zero_on_success);
    registerTmuxTest("test_tmux_killWindow_returns_nonzero_and_logs_caller_when_window_missing", assert_tmux_killWindow_returns_nonzero_and_logs_caller_when_window_missing);
}

describe("tmux_killSession", registerKillSessionTests);
describe("tmux_killPane", registerKillPaneTests);
describe("tmux_killWindow", registerKillWindowTests);
