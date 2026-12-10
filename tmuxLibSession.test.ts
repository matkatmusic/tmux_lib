import { describe, expect, test } from "bun:test";
import { tmux_lib } from "./tmuxLib.ts";
import type { RunResult } from "./tmuxLibInternal.ts";
import { getTmuxLibSession } from "./tmuxLibSession.ts";
import { getLiveTimeoutMs, executeRealTmux, generateUniqueSuffix, setStubRun, registerTmuxTest as liveTest } from "./tests/testTmuxLibHelpersA.ts";
import { addTeardown, installTestHooks } from "./tests/testTmuxLibHelpersC.ts";

function assert_tmux_killSession_runs_kill_session_for_the_named_session(): void {
    const calls: string[][] = [];
    setStubRun(0, "$7 s\n", "", calls);
    expect(getTmuxLibSession().tmux_killSession("s")).toBe(0);
    expect(calls).toEqual([
        ["tmux", "list-sessions", "-F", "#{session_id} #{session_name}"],
        ["tmux", "kill-session", "-t", "$7"],
    ]);
}

function assert_tmux_listClients_returns_non_empty_lines(): void {
    setStubRun(0, "c1\n\nc2\n");
    expect(tmux_lib.tmux_listClients("s")).toEqual(["c1", "c2"]);
}

function assert_tmux_hasSession_returns_the_exit_code_without_logging_for_one(): void {
    setStubRun(1);
    expect(tmux_lib.tmux_hasSession("s")).toBe(1);
}

// Starts a detached real session and returns its id; teardown kills it by id, never by name.
function launchRealSessionAndGetId(session_name: string): string {
    const result: RunResult = executeRealTmux("new-session", "-d", "-P", "-F", "#{session_id}", "-s", session_name);
    expect(result.returncode).toBe(0);
    const sessionId: string = result.stdout.trim();
    addTeardown(executeRealTmux.bind(null, "kill-session", "-t", sessionId));
    return sessionId;
}

function assert_tmux_hasSession_is_false_when_only_a_longer_name_exists(): void {
    const shortName: string = `tl-prefix-${generateUniqueSuffix()}`;
    launchRealSessionAndGetId(`${shortName}-longer`);
    expect(tmux_lib.tmux_hasSession(shortName)).toBe(1);
}

function assert_tmux_hasSession_is_true_for_a_name_with_a_dot(): void {
    const dotName: string = `tl.dot ${generateUniqueSuffix()}`;
    launchRealSessionAndGetId(dotName);
    expect(tmux_lib.tmux_hasSession(dotName)).toBe(0);
}

function assert_tmux_killSession_closes_a_session_whose_name_has_a_dot(): void {
    const dotName: string = `tl.kill ${generateUniqueSuffix()}`;
    const sessionId: string = launchRealSessionAndGetId(dotName);
    expect(tmux_lib.tmux_killSession(dotName)).toBe(0);
    expect(executeRealTmux("has-session", "-t", sessionId).returncode).toBe(1);
}

function registerLiveSessionTests(): void {
    liveTest("tmux_hasSession is false when only a longer name exists", assert_tmux_hasSession_is_false_when_only_a_longer_name_exists, getLiveTimeoutMs());
    liveTest("tmux_hasSession is true for a name with a dot", assert_tmux_hasSession_is_true_for_a_name_with_a_dot, getLiveTimeoutMs());
    liveTest("tmux_killSession closes a session whose name has a dot", assert_tmux_killSession_closes_a_session_whose_name_has_a_dot, getLiveTimeoutMs());
}

function registerSessionTests(): void {
    installTestHooks();
    test("tmux_killSession_runs_kill_session_for_the_named_session", assert_tmux_killSession_runs_kill_session_for_the_named_session);
    test("tmux_listClients_returns_non_empty_lines", assert_tmux_listClients_returns_non_empty_lines);
    test("tmux_hasSession_returns_the_exit_code_without_logging_for_one", assert_tmux_hasSession_returns_the_exit_code_without_logging_for_one);
    describe("live", registerLiveSessionTests);
}

describe("tmuxLibSession", registerSessionTests);
