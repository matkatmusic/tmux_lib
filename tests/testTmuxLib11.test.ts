import { describe, expect, spyOn } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import type { RunResult } from "../tmuxLibInternal.ts";
import { setStubRun, registerTmuxTest, wrapFakeRun } from "./testTmuxLibHelpersA.ts";
import { getCaptureStreams, installTestHooks } from "./testTmuxLibHelpersC.ts";

function buildHasSessionResultWithUnexpectedFailure(argv: string[]): RunResult {
    if (argv[1] === "list-sessions") {
        return { returncode: 0, stdout: "$7 weird\n", stderr: "" };
    }
    return { returncode: 2, stdout: "", stderr: "boom" };
}

function assert_tmux_hasSession_returns_zero_when_session_exists(): void {
    setStubRun(0, "$7 mysess\n");
    const rc: number = tmux_lib.tmux_hasSession("mysess");
    expect(rc).toBe(0);
}

// weak test (4): same as "tmux_hasSession_returns_the_exit_code_without_logging_for_one" in tests/external/tmux_lib/tmux_lib_session.test.ts

function assert_tmux_hasSession_invokes_tmux_has_session_with_dash_t_target(): void {
    const calls: string[][] = [];
    setStubRun(0, "$7 alpha\n", "", calls);
    tmux_lib.tmux_hasSession("alpha");
    expect(calls).toEqual([
        ["tmux", "list-sessions", "-F", "#{session_id} #{session_name}"],
        ["tmux", "has-session", "-t", "$7"],
    ]);
}

function assert_tmux_hasSession_does_not_log_to_stderr_when_session_is_simply_absent(): void {
    setStubRun(1, "", "can't find session: ghost");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    tmux_lib.tmux_hasSession("ghost");
    expect(streams.err()).toBe("");
}

function assert_tmux_hasSession_logs_caller_name_to_stderr_on_unexpected_nonzero_rc(): void {
    spyOn(tmux_lib, "run").mockImplementation(wrapFakeRun(buildHasSessionResultWithUnexpectedFailure));
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    const rc: number = tmux_lib.tmux_hasSession("weird");
    const captured_err: string = streams.err();
    expect(rc).toBe(2);
    expect(captured_err).toContain("assert_tmux_hasSession_logs_caller_name_to_stderr_on_unexpected_nonzero_rc");
    expect(captured_err).toContain("tmux has-session -t $7");
    expect(captured_err).toContain("boom");
}

function assert_tmux_listClients_invokes_tmux_list_clients_with_dash_t_session_name(): void {
    const calls: string[][] = [];
    setStubRun(0, "$7 mysess\n", "", calls);
    tmux_lib.tmux_listClients("mysess");
    expect(calls).toEqual([
        ["tmux", "list-sessions", "-F", "#{session_id} #{session_name}"],
        ["tmux", "list-clients", "-t", "$7"],
    ]);
}

function assert_tmux_listClients_returns_empty_list_when_no_clients_attached(): void {
    setStubRun(0, "");
    expect(tmux_lib.tmux_listClients("sess")).toEqual([]);
}

function assert_tmux_listClients_returns_one_string_per_client_line_on_stdout(): void {
    const stdout: string = "/dev/ttys001: 0: [80x24 xterm-256color] (utf8)\n/dev/ttys002: 1: [120x40 xterm-256color] (utf8)\n";
    setStubRun(0, stdout);
    const result: string[] = tmux_lib.tmux_listClients("sess");
    expect(result).toEqual([
        "/dev/ttys001: 0: [80x24 xterm-256color] (utf8)",
        "/dev/ttys002: 1: [120x40 xterm-256color] (utf8)",
    ]);
}

function assert_tmux_listClients_returns_empty_list_and_logs_caller_when_session_not_found(): void {
    setStubRun(1, "", "can't find session: ghost\n");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    const result: string[] = tmux_lib.tmux_listClients("ghost");
    const err: string = streams.err();
    expect(result).toEqual([]);
    expect(err).toContain("assert_tmux_listClients_returns_empty_list_and_logs_caller_when_session_not_found");
    expect(err).toContain("tmux list-clients -t =ghost");
}

function assert_tmux_capturePane_invokes_tmux_capture_pane_with_dash_p_dash_t_target_when_no_scrollback_requested(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    tmux_lib.tmux_capturePane("session:0.1");
    expect(calls).toEqual([["tmux", "capture-pane", "-p", "-t", "session:0.1"]]);
}

function assert_tmux_capturePane_returns_pane_stdout_text_on_success(): void {
    const pane_text: string = "line one\nline two\n";
    setStubRun(0, pane_text);
    const result: string = tmux_lib.tmux_capturePane("foo:1.0");
    expect(result).toBe(pane_text);
}

function assert_tmux_capturePane_includes_dash_S_negative_offset_when_scrollback_lines_given(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    tmux_lib.tmux_capturePane("sess:0.0", 200);
    expect(calls).toEqual([["tmux", "capture-pane", "-p", "-t", "sess:0.0", "-S", "-200"]]);
}

function assert_tmux_capturePane_returns_empty_string_and_logs_caller_when_target_missing(): void {
    setStubRun(1, "", "can't find pane");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    const result: string = tmux_lib.tmux_capturePane("bogus:9.9");
    const err: string = streams.err();
    expect(result).toBe("");
    expect(err).toContain("command 'tmux capture-pane -p -t bogus:9.9' failed");
    expect(err).toContain("can't find pane");
}

function registerHasSessionTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_hasSession_returns_zero_when_session_exists", assert_tmux_hasSession_returns_zero_when_session_exists);
    registerTmuxTest("test_tmux_hasSession_invokes_tmux_has_session_with_dash_t_target", assert_tmux_hasSession_invokes_tmux_has_session_with_dash_t_target);
    registerTmuxTest("test_tmux_hasSession_does_not_log_to_stderr_when_session_is_simply_absent", assert_tmux_hasSession_does_not_log_to_stderr_when_session_is_simply_absent);
    registerTmuxTest("test_tmux_hasSession_logs_caller_name_to_stderr_on_unexpected_nonzero_rc", assert_tmux_hasSession_logs_caller_name_to_stderr_on_unexpected_nonzero_rc);
}

function registerListClientsTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_listClients_invokes_tmux_list_clients_with_dash_t_session_name", assert_tmux_listClients_invokes_tmux_list_clients_with_dash_t_session_name);
    registerTmuxTest("test_tmux_listClients_returns_empty_list_when_no_clients_attached", assert_tmux_listClients_returns_empty_list_when_no_clients_attached);
    registerTmuxTest("test_tmux_listClients_returns_one_string_per_client_line_on_stdout", assert_tmux_listClients_returns_one_string_per_client_line_on_stdout);
    registerTmuxTest("test_tmux_listClients_returns_empty_list_and_logs_caller_when_session_not_found", assert_tmux_listClients_returns_empty_list_and_logs_caller_when_session_not_found);
}

function registerCapturePaneTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_capturePane_invokes_tmux_capture_pane_with_dash_p_dash_t_target_when_no_scrollback_requested", assert_tmux_capturePane_invokes_tmux_capture_pane_with_dash_p_dash_t_target_when_no_scrollback_requested);
    registerTmuxTest("test_tmux_capturePane_returns_pane_stdout_text_on_success", assert_tmux_capturePane_returns_pane_stdout_text_on_success);
    registerTmuxTest("test_tmux_capturePane_includes_dash_S_negative_offset_when_scrollback_lines_given", assert_tmux_capturePane_includes_dash_S_negative_offset_when_scrollback_lines_given);
    registerTmuxTest("test_tmux_capturePane_returns_empty_string_and_logs_caller_when_target_missing", assert_tmux_capturePane_returns_empty_string_and_logs_caller_when_target_missing);
}

describe("tmux_hasSession", registerHasSessionTests);
describe("tmux_listClients", registerListClientsTests);
describe("tmux_capturePane", registerCapturePaneTests);
