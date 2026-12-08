import { describe, expect } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { setStubRun, registerTmuxTest } from "./testTmuxLibHelpersA.ts";
import { getCaptureStreams, installTestHooks } from "./testTmuxLibHelpersC.ts";

function assert_tmux_listPanes_uses_default_pane_id_and_title_format_when_no_extras_given(): void {
    const calls: string[][] = [];
    setStubRun(0, "%0 alpha\n", "", calls);
    tmux_lib.tmux_listPanes("session:0");
    expect(calls).toEqual([["tmux", "list-panes", "-t", "session:0", "-F", "#{pane_id} #{pane_title}"]]);
}

function assert_tmux_listPanes_passes_extra_args_through_when_extras_given_and_omits_default_format(): void {
    const calls: string[][] = [];
    setStubRun(0, "alpha\n", "", calls);
    tmux_lib.tmux_listPanes("session:0", "-F", "#{pane_title}");
    expect(calls).toEqual([["tmux", "list-panes", "-t", "session:0", "-F", "#{pane_title}"]]);
}

function assert_tmux_listPanes_returns_one_string_per_pane_line(): void {
    setStubRun(0, "%0 alpha\n%1 beta\n%2 gamma\n");
    const panes: string[] = tmux_lib.tmux_listPanes("session:0");
    expect(panes).toEqual(["%0 alpha", "%1 beta", "%2 gamma"]);
}

function assert_tmux_listPanes_returns_empty_list_when_no_panes_in_stdout(): void {
    setStubRun(0, "");
    expect(tmux_lib.tmux_listPanes("session:0")).toEqual([]);
}

function assert_tmux_listPanes_returns_empty_list_and_logs_caller_when_target_missing(): void {
    setStubRun(1, "", "can't find session");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    const panes: string[] = tmux_lib.tmux_listPanes("nope");
    const err: string = streams.err();
    expect(panes).toEqual([]);
    expect(err).toContain("assert_tmux_listPanes_returns_empty_list_and_logs_caller_when_target_missing");
    expect(err).toContain("can't find session");
}

function assert_tmux_listWindows_uses_default_window_index_and_name_format_when_no_extras_given(): void {
    const calls: string[][] = [];
    setStubRun(0, "$7 mysession\n", "", calls);
    tmux_lib.tmux_listWindows("mysession");
    expect(calls).toEqual([
        ["tmux", "list-sessions", "-F", "#{session_id} #{session_name}"],
        ["tmux", "list-windows", "-t", "$7", "-F", "#{window_index} #{window_name}"],
    ]);
}

function assert_tmux_listWindows_passes_extra_args_through_when_extras_given_and_omits_default_format(): void {
    const calls: string[][] = [];
    setStubRun(0, "$7 mysession\n", "", calls);
    tmux_lib.tmux_listWindows("mysession", "-F", "#{window_name}");
    expect(calls).toEqual([
        ["tmux", "list-sessions", "-F", "#{session_id} #{session_name}"],
        ["tmux", "list-windows", "-t", "$7", "-F", "#{window_name}"],
    ]);
}

function assert_tmux_listWindows_returns_one_string_per_window_line(): void {
    setStubRun(0, "0 main\n1 logs\n2 editor\n");
    const result: string[] = tmux_lib.tmux_listWindows("mysession");
    expect(result).toEqual(["0 main", "1 logs", "2 editor"]);
}

function assert_tmux_listWindows_returns_empty_list_when_no_windows_in_stdout(): void {
    setStubRun(0, "\n");
    expect(tmux_lib.tmux_listWindows("mysession")).toEqual([]);
}

function assert_tmux_listWindows_returns_empty_list_and_logs_caller_when_session_missing(): void {
    setStubRun(1, "", "can't find session: ghost");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    const result: string[] = tmux_lib.tmux_listWindows("ghost");
    const err: string = streams.err();
    expect(result).toEqual([]);
    expect(err).toContain("assert_tmux_listWindows_returns_empty_list_and_logs_caller_when_session_missing");
    expect(err).toContain("ghost");
}

function registerListPanesTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_listPanes_uses_default_pane_id_and_title_format_when_no_extras_given", assert_tmux_listPanes_uses_default_pane_id_and_title_format_when_no_extras_given);
    registerTmuxTest("test_tmux_listPanes_passes_extra_args_through_when_extras_given_and_omits_default_format", assert_tmux_listPanes_passes_extra_args_through_when_extras_given_and_omits_default_format);
    registerTmuxTest("test_tmux_listPanes_returns_one_string_per_pane_line", assert_tmux_listPanes_returns_one_string_per_pane_line);
    registerTmuxTest("test_tmux_listPanes_returns_empty_list_when_no_panes_in_stdout", assert_tmux_listPanes_returns_empty_list_when_no_panes_in_stdout);
    registerTmuxTest("test_tmux_listPanes_returns_empty_list_and_logs_caller_when_target_missing", assert_tmux_listPanes_returns_empty_list_and_logs_caller_when_target_missing);
}

function registerListWindowsTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_listWindows_uses_default_window_index_and_name_format_when_no_extras_given", assert_tmux_listWindows_uses_default_window_index_and_name_format_when_no_extras_given);
    registerTmuxTest("test_tmux_listWindows_passes_extra_args_through_when_extras_given_and_omits_default_format", assert_tmux_listWindows_passes_extra_args_through_when_extras_given_and_omits_default_format);
    registerTmuxTest("test_tmux_listWindows_returns_one_string_per_window_line", assert_tmux_listWindows_returns_one_string_per_window_line);
    registerTmuxTest("test_tmux_listWindows_returns_empty_list_when_no_windows_in_stdout", assert_tmux_listWindows_returns_empty_list_when_no_windows_in_stdout);
    registerTmuxTest("test_tmux_listWindows_returns_empty_list_and_logs_caller_when_session_missing", assert_tmux_listWindows_returns_empty_list_and_logs_caller_when_session_missing);
}

describe("tmux_listPanes", registerListPanesTests);
describe("tmux_listWindows", registerListWindowsTests);
