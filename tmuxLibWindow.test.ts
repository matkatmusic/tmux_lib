import { describe, expect, test } from "bun:test";
import { tmux_lib } from "./tmuxLib.ts";
import type { RunResult } from "./tmuxLibInternal.ts";
import { getTmuxLibWindow } from "./tmuxLibWindow.ts";
import { getLiveTimeoutMs, executeRealTmux, generateUniqueSuffix, setStubRun, registerTmuxTest as liveTest } from "./tests/testTmuxLibHelpersA.ts";
import { addTeardown, installTestHooks } from "./tests/testTmuxLibHelpersC.ts";

function assert_tmux_killWindow_runs_kill_window_for_the_target(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    expect(getTmuxLibWindow().tmux_killWindow("s:1")).toBe(0);
    expect(calls).toEqual([["tmux", "kill-window", "-t", "s:1"]]);
}

function assert_tmux_windowExists_matches_the_exact_window_name(): void {
    setStubRun(0, "main\nmain2\n");
    expect(tmux_lib.tmux_windowExists("s", "main")).toBe(0);
    expect(tmux_lib.tmux_windowExists("s", "mai")).toBe(1);
}

function closeRealSessionById(sessionId: string): void {
    executeRealTmux("kill-session", "-t", sessionId);
}

function assert_tmux_listWindows_lists_the_windows_of_a_session_whose_name_has_a_dot(): void {
    const dotName: string = `tl.win ${generateUniqueSuffix()}`;
    const result: RunResult = executeRealTmux("new-session", "-d", "-P", "-F", "#{session_id}", "-s", dotName, "-n", "first");
    expect(result.returncode).toBe(0);
    const sessionId: string = result.stdout.trim();
    addTeardown(closeRealSessionById.bind(undefined, sessionId));
    const windows: string[] = tmux_lib.tmux_listWindows(dotName, "-F", "#{window_name}");
    expect(windows).toEqual(["first"]);
}

function registerLiveWindowTests(): void {
    liveTest("tmux_listWindows lists the windows of a session whose name has a dot", assert_tmux_listWindows_lists_the_windows_of_a_session_whose_name_has_a_dot, getLiveTimeoutMs());
}

function registerWindowTests(): void {
    installTestHooks();
    test("tmux_killWindow_runs_kill_window_for_the_target", assert_tmux_killWindow_runs_kill_window_for_the_target);
    test("tmux_windowExists_matches_the_exact_window_name", assert_tmux_windowExists_matches_the_exact_window_name);
    describe("live", registerLiveWindowTests);
}

describe("tmuxLibWindow", registerWindowTests);
