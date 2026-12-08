import { describe, expect, test } from "bun:test";
import { tmux_lib_internal, type RunResult } from "./tmuxLibInternal.ts";
import { getLiveTimeoutMs, executeRealTmux, generateUniqueSuffix, registerTmuxTest as liveTest } from "./tests/testTmuxLibHelpersA.ts";
import { addTeardown, installTestHooks } from "./tests/testTmuxLibHelpersC.ts";
import { setInternalRunStub, setInternalRunThrow } from "./tests/testTmuxLibInternalHelpers.ts";

function assert_default_runner_returns_the_exit_code_and_silences_output(): void {
    const calls: string[][] = [];
    setInternalRunStub(3, "", "", calls);
    expect(tmux_lib_internal._tmux_default_runner(["tmux", "new-session"])).toBe(3);
    expect(calls).toEqual([["tmux", "new-session"]]);
}

function assert_run_joins_output_and_strips_trailing_newlines(): void {
    const calls: string[][] = [];
    setInternalRunStub(0, "out\n", "err\n\n", calls);
    expect(tmux_lib_internal._tmux_run("list-sessions", "-F")).toBe("out\nerr");
    expect(calls).toEqual([["tmux", "list-sessions", "-F"]]);
}

function assert_run_reports_a_missing_tmux(): void {
    setInternalRunThrow(new tmux_lib_internal.FileNotFoundError("gone"));
    expect(tmux_lib_internal._tmux_run("ls")).toBe("(tmux not found)");
}

function assert_session_exists_is_true_only_for_exit_code_zero(): void {
    setInternalRunStub(0, "other\ns\n");
    expect(tmux_lib_internal._tmux_session_exists("s")).toBe(true);
    setInternalRunStub(0, "other\n");
    expect(tmux_lib_internal._tmux_session_exists("s")).toBe(false);
    setInternalRunStub(1, "s\n");
    expect(tmux_lib_internal._tmux_session_exists("s")).toBe(false);
}

function assert_session_exists_is_false_when_tmux_is_missing(): void {
    setInternalRunThrow(new tmux_lib_internal.FileNotFoundError("gone"));
    expect(tmux_lib_internal._tmux_session_exists("s")).toBe(false);
}

function stopRealSessionById(sessionId: string): void {
    executeRealTmux("kill-session", "-t", sessionId);
}

// Starts a detached real session and returns its id; teardown kills it by id, never by name.
function createRealSessionAndGetId(session_name: string): string {
    const result: RunResult = executeRealTmux("new-session", "-d", "-P", "-F", "#{session_id}", "-s", session_name);
    expect(result.returncode).toBe(0);
    const sessionId: string = result.stdout.trim();
    addTeardown(stopRealSessionById.bind(null, sessionId));
    return sessionId;
}

function assert_live_session_exists_is_true_for_a_name_with_a_dot(): void {
    const dotName: string = `tl.exists ${generateUniqueSuffix()}`;
    createRealSessionAndGetId(dotName);
    expect(tmux_lib_internal._tmux_session_exists(dotName)).toBe(true);
}

function assert_live_session_exists_is_false_when_only_a_longer_name_exists(): void {
    const shortName: string = `tl-exists-${generateUniqueSuffix()}`;
    createRealSessionAndGetId(`${shortName}-longer`);
    expect(tmux_lib_internal._tmux_session_exists(shortName)).toBe(false);
}

function registerLiveTests(): void {
    const liveTimeoutMs: number = getLiveTimeoutMs();
    liveTest("_tmux_session_exists is true for a name with a dot", assert_live_session_exists_is_true_for_a_name_with_a_dot, liveTimeoutMs);
    liveTest("_tmux_session_exists is false when only a longer name exists", assert_live_session_exists_is_false_when_only_a_longer_name_exists, liveTimeoutMs);
}

function assert_default_send_sends_keys_to_the_pane(): void {
    const calls: string[][] = [];
    setInternalRunStub(0, "", "", calls);
    tmux_lib_internal._tmux_default_send("%1", "Enter");
    expect(calls).toEqual([["tmux", "send-keys", "-t", "%1", "Enter"]]);
}

function assert_live_pane_ids_strips_lines_and_drops_blanks(): void {
    setInternalRunStub(0, " %1 \n\n%2\n");
    expect(tmux_lib_internal._tmux_live_pane_ids()).toEqual(new Set<string>(["%1", "%2"]));
}

function assert_listLivePaneIds_is_empty_on_nonzero_exit(): void {
    setInternalRunStub(1, "%1\n");
    expect(tmux_lib_internal._tmux_listLivePaneIds("w")).toEqual(new Set<string>());
}

function assert_paneCurrentCommand_strips_the_command_name(): void {
    setInternalRunStub(0, "bash\n");
    expect(tmux_lib_internal._tmux_paneCurrentCommand("%1")).toBe("bash");
}

function assert_kill_pane_targets_the_pane(): void {
    const calls: string[][] = [];
    setInternalRunStub(0, "", "", calls);
    tmux_lib_internal._tmux_kill_pane("%9");
    expect(calls).toEqual([["tmux", "kill-pane", "-t", "%9"]]);
}

function registerInternal03Tests(): void {
    installTestHooks();
    test("_tmux_default_runner_returns_the_exit_code_and_silences_output", assert_default_runner_returns_the_exit_code_and_silences_output);
    test("_tmux_run_joins_output_and_strips_trailing_newlines", assert_run_joins_output_and_strips_trailing_newlines);
    test("_tmux_run_reports_a_missing_tmux", assert_run_reports_a_missing_tmux);
    test("_tmux_session_exists_is_true_only_for_exit_code_zero", assert_session_exists_is_true_only_for_exit_code_zero);
    test("_tmux_session_exists_is_false_when_tmux_is_missing", assert_session_exists_is_false_when_tmux_is_missing);
    describe("live", registerLiveTests);
    test("_tmux_default_send_sends_keys_to_the_pane", assert_default_send_sends_keys_to_the_pane);
    test("_tmux_live_pane_ids_strips_lines_and_drops_blanks", assert_live_pane_ids_strips_lines_and_drops_blanks);
    test("_tmux_listLivePaneIds_is_empty_on_nonzero_exit", assert_listLivePaneIds_is_empty_on_nonzero_exit);
    test("_tmux_paneCurrentCommand_strips_the_command_name", assert_paneCurrentCommand_strips_the_command_name);
    test("_tmux_kill_pane_targets_the_pane", assert_kill_pane_targets_the_pane);
}

describe("tmuxLibInternal03", registerInternal03Tests);
