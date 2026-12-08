import { describe, expect } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { tmux_lib_internal, type RunResult } from "../tmuxLibInternal.ts";
import { getLiveTimeoutMs, registerTmuxTest } from "./testTmuxLibHelpersA.ts";
import { createSessionNameFixture, createSessionPanesFixture } from "./testTmuxLibHelpersB.ts";
import { installTestHooks } from "./testTmuxLibHelpersC.ts";

function buildTextRunOptions(): { capture_output: true; text: true; check: false } {
    return { capture_output: true, text: true, check: false };
}

function executeInvalidUtf8Run(): RunResult {
    return tmux_lib.run(["printf", "\\377"], buildTextRunOptions());
}

function executeRunWithNulInArgv(): RunResult {
    return tmux_lib.run(["tmux", "has-session", "-t", "a\0b"], buildTextRunOptions());
}

function executePaneCurrentCommandWithNul(): string {
    return tmux_lib._tmux_paneCurrentCommand("%1\0");
}

function executeListLivePaneIdsWithNul(): Set<string> {
    return tmux_lib._tmux_listLivePaneIds("s\0");
}

function executeRunOfMissingBinary(): RunResult {
    return tmux_lib.run(["/nonexistent/tmux-binary"], buildTextRunOptions());
}

function assert_hasSession_returnsFalse_afterKill(): void {
    const session_name: string = createSessionNameFixture();
    expect(tmux_lib.tmux_newSession(session_name)).toBe(0);
    expect(tmux_lib.tmux_killSession(session_name)).toBe(0);
    const rc: number = tmux_lib.tmux_hasSession(session_name);
    expect(rc).not.toBe(0);
}

function assert_hasSession_returnsFalse_forNonexistentSession(): void {
    const session_name: string = createSessionNameFixture();
    const rc: number = tmux_lib.tmux_hasSession(session_name);
    expect(rc).not.toBe(0);
}

function assert_hasSession_returnsTrue_forExistingSession(): void {
    const session_name: string = createSessionNameFixture();
    expect(tmux_lib.tmux_newSession(session_name)).toBe(0);
    const rc: number = tmux_lib.tmux_hasSession(session_name);
    expect(rc).toBe(0);
}

function assert_listPanes_newSession_hasOnePane(): void {
    const tmux_session_panes: string = createSessionPanesFixture();
    const panes: string[] = tmux_lib.tmux_listPanes(tmux_session_panes);
    expect(panes.length).toBe(1);
}

function assert_listPanes_afterNewPane_hasTwoPanes(): void {
    const tmux_session_panes: string = createSessionPanesFixture();
    expect(tmux_lib.tmux_newPane(tmux_session_panes)).toBe(0);
    const panes: string[] = tmux_lib.tmux_listPanes(tmux_session_panes);
    expect(panes.length).toBe(2);
}

function assert_listPanes_afterKillPane_hasOnePane(): void {
    const tmux_session_panes: string = createSessionPanesFixture();
    expect(tmux_lib.tmux_newPane(tmux_session_panes)).toBe(0);
    const ids: string[] = tmux_lib.tmux_listPanes(tmux_session_panes, "-F", "#{pane_id}");
    expect(tmux_lib.tmux_killPane(ids[1]!)).toBe(0);
    const rows: string[] = tmux_lib.tmux_listPanes(tmux_session_panes);
    expect(rows.length).toBe(1);
}

function assert_parity_run_passes_runtime_process_env_changes_to_the_child(): void {
    process.env.TMUX_LIB_TS_PARITY_VAR = "from-runtime";
    const result: RunResult = tmux_lib.run(["sh", "-c", "printf %s \"$TMUX_LIB_TS_PARITY_VAR\""], buildTextRunOptions());
    delete process.env.TMUX_LIB_TS_PARITY_VAR;
    expect(result.stdout).toBe("from-runtime");
}

function assert_parity_run_text_mode_turns_crlf_and_lone_cr_into_lf(): void {
    const result: RunResult = tmux_lib.run(["printf", "a\\r\\nb\\rc\\n"], buildTextRunOptions());
    expect(result.stdout).toBe("a\nb\nc\n");
}

function assert_parity_run_text_mode_throws_UnicodeDecodeError_on_invalid_utf8(): void {
    expect(executeInvalidUtf8Run).toThrow(tmux_lib_internal.UnicodeDecodeError);
    expect(executeInvalidUtf8Run).toThrow(tmux_lib_internal.ValueError);
}

function assert_parity_run_text_mode_keeps_a_leading_BOM(): void {
    const result: RunResult = tmux_lib.run(["printf", "\\357\\273\\277x"], buildTextRunOptions());
    expect(result.stdout).toBe("\u{feff}x");
}

function assert_parity_run_binary_mode_returns_bytes_and_devnull_returns_null(): void {
    const captured = tmux_lib.run(["printf", "a\\r\\n"], { capture_output: true });
    expect(Array.from(captured.stdout!)).toEqual([97, 13, 10]);
    const discarded = tmux_lib.run(["printf", "a"], { stdout: "DEVNULL", stderr: "DEVNULL", check: false });
    expect(discarded.stdout).toBeNull();
    expect(discarded.stderr).toBeNull();
}

function assert_parity_run_throws_ValueError_embedded_null_byte_when_argv_has_a_NUL(): void {
    expect(executeRunWithNulInArgv).toThrow(tmux_lib_internal.ValueError);
    expect(executeRunWithNulInArgv).toThrow("embedded null byte");
}

function assert_parity_ValueError_from_a_NUL_in_argv_propagates_through_the_OSError_only_catches(): void {
    expect(executePaneCurrentCommandWithNul).toThrow(tmux_lib_internal.ValueError);
    expect(executeListLivePaneIdsWithNul).toThrow(tmux_lib_internal.ValueError);
}

function assert_parity_missing_binary_is_FileNotFoundError(): void {
    expect(executeRunOfMissingBinary).toThrow(tmux_lib_internal.FileNotFoundError);
}

function registerLiveTests(): void {
    installTestHooks();
    registerTmuxTest("test_hasSession_returnsFalse_afterKill", assert_hasSession_returnsFalse_afterKill, getLiveTimeoutMs());
    registerTmuxTest("test_hasSession_returnsFalse_forNonexistentSession", assert_hasSession_returnsFalse_forNonexistentSession, getLiveTimeoutMs());
    registerTmuxTest("test_hasSession_returnsTrue_forExistingSession", assert_hasSession_returnsTrue_forExistingSession, getLiveTimeoutMs());
    registerTmuxTest("test_listPanes_newSession_hasOnePane", assert_listPanes_newSession_hasOnePane, getLiveTimeoutMs());
    registerTmuxTest("test_listPanes_afterNewPane_hasTwoPanes", assert_listPanes_afterNewPane_hasTwoPanes, getLiveTimeoutMs());
    // weak test (2): only checks the result type; passes when capture fails and returns ""
    registerTmuxTest("test_listPanes_afterKillPane_hasOnePane", assert_listPanes_afterKillPane_hasOnePane, getLiveTimeoutMs());
}

// === Added for Python parity: no Python twin ===

function registerParityTests(): void {
    installTestHooks();
    registerTmuxTest("parity_run_passes_runtime_process_env_changes_to_the_child", assert_parity_run_passes_runtime_process_env_changes_to_the_child);
    registerTmuxTest("parity_run_text_mode_turns_crlf_and_lone_cr_into_lf", assert_parity_run_text_mode_turns_crlf_and_lone_cr_into_lf);
    registerTmuxTest("parity_run_text_mode_throws_UnicodeDecodeError_on_invalid_utf8", assert_parity_run_text_mode_throws_UnicodeDecodeError_on_invalid_utf8);
    registerTmuxTest("parity_run_text_mode_keeps_a_leading_BOM", assert_parity_run_text_mode_keeps_a_leading_BOM);
    registerTmuxTest("parity_run_binary_mode_returns_bytes_and_devnull_returns_null", assert_parity_run_binary_mode_returns_bytes_and_devnull_returns_null);
    registerTmuxTest("parity_run_throws_ValueError_embedded_null_byte_when_argv_has_a_NUL", assert_parity_run_throws_ValueError_embedded_null_byte_when_argv_has_a_NUL);
    registerTmuxTest("parity_ValueError_from_a_NUL_in_argv_propagates_through_the_OSError_only_catches", assert_parity_ValueError_from_a_NUL_in_argv_propagates_through_the_OSError_only_catches);
    registerTmuxTest("parity_missing_binary_is_FileNotFoundError", assert_parity_missing_binary_is_FileNotFoundError);
}

describe("live", registerLiveTests);
describe("parity", registerParityTests);
