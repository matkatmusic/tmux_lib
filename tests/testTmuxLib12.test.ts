import { describe, expect, spyOn } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { setStubRun, test } from "./testTmuxLibHelpersA.ts";
import { getCaptureStreams, buildPyLambda, installTestHooks } from "./testTmuxLibHelpersC.ts";

function listWindowsMainLogsEditor(_session: string, ..._args: string[]): string[] {
    return ["main", "logs", "editor"];
}

function listWindowsMainEditor(_session: string, ..._args: string[]): string[] {
    return ["main", "editor"];
}

function listWindowsLogsOnly(_session: string, ..._args: string[]): string[] {
    return ["logs"];
}

function listPanesEditorShellLogs(): string[] {
    return ["editor", "shell", "logs"];
}

function listPanesEditorLogs(): string[] {
    return ["editor", "logs"];
}

function listPanesEditorShellExtraLogs(): string[] {
    return ["editor", "shell-extra", "logs"];
}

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

function assert_tmux_windowExists_returns_zero_when_window_name_appears_in_listed_windows(): void {
    spyOn(tmux_lib, "tmux_listWindows").mockImplementation(buildPyLambda(1, Infinity, listWindowsMainLogsEditor));
    expect(tmux_lib.tmux_windowExists("sess", "logs")).toBe(0);
}

function assert_tmux_windowExists_returns_one_when_window_name_not_in_listed_windows(): void {
    spyOn(tmux_lib, "tmux_listWindows").mockImplementation(buildPyLambda(1, Infinity, listWindowsMainEditor));
    expect(tmux_lib.tmux_windowExists("sess", "logs")).toBe(1);
}

function assert_tmux_windowExists_uses_exact_match_not_substring(): void {
    spyOn(tmux_lib, "tmux_listWindows").mockImplementation(buildPyLambda(1, Infinity, listWindowsLogsOnly));
    expect(tmux_lib.tmux_windowExists("sess", "log")).toBe(1);
}

function assert_tmux_paneHasTitle_returns_zero_when_title_appears_in_listed_panes(): void {
    spyOn(tmux_lib, "tmux_listPanes").mockImplementation(listPanesEditorShellLogs);
    expect(tmux_lib.tmux_paneHasTitle("sess:0", "shell")).toBe(0);
}

function assert_tmux_paneHasTitle_returns_one_when_title_not_in_listed_panes(): void {
    spyOn(tmux_lib, "tmux_listPanes").mockImplementation(listPanesEditorLogs);
    expect(tmux_lib.tmux_paneHasTitle("sess:0", "shell")).toBe(1);
}

function assert_tmux_paneHasTitle_uses_exact_match_not_substring(): void {
    spyOn(tmux_lib, "tmux_listPanes").mockImplementation(listPanesEditorShellExtraLogs);
    expect(tmux_lib.tmux_paneHasTitle("sess:0", "shell")).toBe(1);
}

function registerListPanesTests(): void {
    installTestHooks();
    test("test_tmux_listPanes_uses_default_pane_id_and_title_format_when_no_extras_given", assert_tmux_listPanes_uses_default_pane_id_and_title_format_when_no_extras_given);
    test("test_tmux_listPanes_passes_extra_args_through_when_extras_given_and_omits_default_format", assert_tmux_listPanes_passes_extra_args_through_when_extras_given_and_omits_default_format);
    test("test_tmux_listPanes_returns_one_string_per_pane_line", assert_tmux_listPanes_returns_one_string_per_pane_line);
    test("test_tmux_listPanes_returns_empty_list_when_no_panes_in_stdout", assert_tmux_listPanes_returns_empty_list_when_no_panes_in_stdout);
    test("test_tmux_listPanes_returns_empty_list_and_logs_caller_when_target_missing", assert_tmux_listPanes_returns_empty_list_and_logs_caller_when_target_missing);
}

function registerListWindowsTests(): void {
    installTestHooks();
    test("test_tmux_listWindows_uses_default_window_index_and_name_format_when_no_extras_given", assert_tmux_listWindows_uses_default_window_index_and_name_format_when_no_extras_given);
    test("test_tmux_listWindows_passes_extra_args_through_when_extras_given_and_omits_default_format", assert_tmux_listWindows_passes_extra_args_through_when_extras_given_and_omits_default_format);
    test("test_tmux_listWindows_returns_one_string_per_window_line", assert_tmux_listWindows_returns_one_string_per_window_line);
    test("test_tmux_listWindows_returns_empty_list_when_no_windows_in_stdout", assert_tmux_listWindows_returns_empty_list_when_no_windows_in_stdout);
    test("test_tmux_listWindows_returns_empty_list_and_logs_caller_when_session_missing", assert_tmux_listWindows_returns_empty_list_and_logs_caller_when_session_missing);
}

function registerWindowExistsTests(): void {
    installTestHooks();
    test("test_tmux_windowExists_returns_zero_when_window_name_appears_in_listed_windows", assert_tmux_windowExists_returns_zero_when_window_name_appears_in_listed_windows);
    test("test_tmux_windowExists_returns_one_when_window_name_not_in_listed_windows", assert_tmux_windowExists_returns_one_when_window_name_not_in_listed_windows);
    test("test_tmux_windowExists_uses_exact_match_not_substring", assert_tmux_windowExists_uses_exact_match_not_substring);
}

// weak test (3): checks only the arguments a mocked internal helper receives

function registerPaneHasTitleTests(): void {
    installTestHooks();
    test("test_tmux_paneHasTitle_returns_zero_when_title_appears_in_listed_panes", assert_tmux_paneHasTitle_returns_zero_when_title_appears_in_listed_panes);
    test("test_tmux_paneHasTitle_returns_one_when_title_not_in_listed_panes", assert_tmux_paneHasTitle_returns_one_when_title_not_in_listed_panes);
    test("test_tmux_paneHasTitle_uses_exact_match_not_substring", assert_tmux_paneHasTitle_uses_exact_match_not_substring);
}

// weak test (3): checks only the arguments and argument count a mocked internal helper receives

describe("tmux_listPanes", registerListPanesTests);
describe("tmux_listWindows", registerListWindowsTests);
describe("tmux_windowExists", registerWindowExistsTests);
describe("tmux_paneHasTitle", registerPaneHasTitleTests);
