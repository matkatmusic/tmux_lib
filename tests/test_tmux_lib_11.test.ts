import { expect, spyOn } from "bun:test";
import { tmux_lib } from "../tmux_lib.ts";
import type { RunResult } from "../tmux_lib_internal.ts";
import { setStubRun, test, wrapFakeRun } from "./test_tmux_lib_helpers_a.ts";
import { getCaptureStreams, installTestHooks } from "./test_tmux_lib_helpers_c.ts";

installTestHooks();

test("test_tmux_hasSession_returns_zero_when_session_exists", (): void => {
  setStubRun(0, "$7 mysess\n");
  const rc: number = tmux_lib.tmux_hasSession("mysess");
  expect(rc).toBe(0);
});

// weak test (4): same as "tmux_hasSession_returns_the_exit_code_without_logging_for_one" in tests/external/tmux_lib/tmux_lib_session.test.ts
// test("test_tmux_hasSession_returns_one_when_session_does_not_exist", (): void => {
//   setStubRun(1);
//   const rc: number = tmux_lib.tmux_hasSession("ghost");
//   expect(rc).toBe(1);
// });

test("test_tmux_hasSession_invokes_tmux_has_session_with_dash_t_target", (): void => {
  const calls: string[][] = [];
  setStubRun(0, "$7 alpha\n", "", calls);
  tmux_lib.tmux_hasSession("alpha");
  expect(calls).toEqual([
    ["tmux", "list-sessions", "-F", "#{session_id} #{session_name}"],
    ["tmux", "has-session", "-t", "$7"],
  ]);
});

test("test_tmux_hasSession_does_not_log_to_stderr_when_session_is_simply_absent", (): void => {
  setStubRun(1, "", "can't find session: ghost");
  const streams: { out: () => string; err: () => string } = getCaptureStreams();
  tmux_lib.tmux_hasSession("ghost");
  expect(streams.err()).toBe("");
});

test("test_tmux_hasSession_logs_caller_name_to_stderr_on_unexpected_nonzero_rc", (): void => {
  spyOn(tmux_lib, "run").mockImplementation(wrapFakeRun((argv: string[]): RunResult => {
    if (argv[1] === "list-sessions") {
      return { returncode: 0, stdout: "$7 weird\n", stderr: "" };
    }
    return { returncode: 2, stdout: "", stderr: "boom" };
  }));
  const streams: { out: () => string; err: () => string } = getCaptureStreams();
  let rc: number | undefined;
  function test_tmux_hasSession_logs_caller_name_to_stderr_on_unexpected_nonzero_rc(): void {
    rc = tmux_lib.tmux_hasSession("weird");
  }
  test_tmux_hasSession_logs_caller_name_to_stderr_on_unexpected_nonzero_rc();
  const captured_err: string = streams.err();
  expect(rc).toBe(2);
  expect(captured_err).toContain("test_tmux_hasSession_logs_caller_name_to_stderr_on_unexpected_nonzero_rc");
  expect(captured_err).toContain("tmux has-session -t $7");
  expect(captured_err).toContain("boom");
});

test("test_tmux_listClients_invokes_tmux_list_clients_with_dash_t_session_name", (): void => {
  const calls: string[][] = [];
  setStubRun(0, "$7 mysess\n", "", calls);
  tmux_lib.tmux_listClients("mysess");
  expect(calls).toEqual([
    ["tmux", "list-sessions", "-F", "#{session_id} #{session_name}"],
    ["tmux", "list-clients", "-t", "$7"],
  ]);
});

test("test_tmux_listClients_returns_empty_list_when_no_clients_attached", (): void => {
  setStubRun(0, "");
  expect(tmux_lib.tmux_listClients("sess")).toEqual([]);
});

test("test_tmux_listClients_returns_one_string_per_client_line_on_stdout", (): void => {
  const stdout: string = "/dev/ttys001: 0: [80x24 xterm-256color] (utf8)\n/dev/ttys002: 1: [120x40 xterm-256color] (utf8)\n";
  setStubRun(0, stdout);
  const result: string[] = tmux_lib.tmux_listClients("sess");
  expect(result).toEqual([
    "/dev/ttys001: 0: [80x24 xterm-256color] (utf8)",
    "/dev/ttys002: 1: [120x40 xterm-256color] (utf8)",
  ]);
});

test("test_tmux_listClients_returns_empty_list_and_logs_caller_when_session_not_found", (): void => {
  setStubRun(1, "", "can't find session: ghost\n");
  const streams: { out: () => string; err: () => string } = getCaptureStreams();
  let result: string[] | undefined;
  function caller_frame(): void {
    result = tmux_lib.tmux_listClients("ghost");
  }
  caller_frame();
  const err: string = streams.err();
  expect(result).toEqual([]);
  expect(err).toContain("caller_frame");
  expect(err).toContain("tmux list-clients -t =ghost");
});

test("test_tmux_capturePane_invokes_tmux_capture_pane_with_dash_p_dash_t_target_when_no_scrollback_requested", (): void => {
  const calls: string[][] = [];
  setStubRun(0, "", "", calls);
  tmux_lib.tmux_capturePane("session:0.1");
  expect(calls).toEqual([["tmux", "capture-pane", "-p", "-t", "session:0.1"]]);
});

test("test_tmux_capturePane_returns_pane_stdout_text_on_success", (): void => {
  const pane_text: string = "line one\nline two\n";
  setStubRun(0, pane_text);
  const result: string = tmux_lib.tmux_capturePane("foo:1.0");
  expect(result).toBe(pane_text);
});

test("test_tmux_capturePane_includes_dash_S_negative_offset_when_scrollback_lines_given", (): void => {
  const calls: string[][] = [];
  setStubRun(0, "", "", calls);
  tmux_lib.tmux_capturePane("sess:0.0", 200);
  expect(calls).toEqual([["tmux", "capture-pane", "-p", "-t", "sess:0.0", "-S", "-200"]]);
});

test("test_tmux_capturePane_returns_empty_string_and_logs_caller_when_target_missing", (): void => {
  setStubRun(1, "", "can't find pane");
  const streams: { out: () => string; err: () => string } = getCaptureStreams();
  const result: string = tmux_lib.tmux_capturePane("bogus:9.9");
  const err: string = streams.err();
  expect(result).toBe("");
  expect(err).toContain("command 'tmux capture-pane -p -t bogus:9.9' failed");
  expect(err).toContain("can't find pane");
});
