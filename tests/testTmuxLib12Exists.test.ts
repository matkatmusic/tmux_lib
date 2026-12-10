import { describe, expect, spyOn } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { registerTmuxTest } from "./testTmuxLibHelpersA.ts";
import { buildPyLambda, installTestHooks } from "./testTmuxLibHelpersC.ts";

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

function registerWindowExistsTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_windowExists_returns_zero_when_window_name_appears_in_listed_windows", assert_tmux_windowExists_returns_zero_when_window_name_appears_in_listed_windows);
    registerTmuxTest("test_tmux_windowExists_returns_one_when_window_name_not_in_listed_windows", assert_tmux_windowExists_returns_one_when_window_name_not_in_listed_windows);
    registerTmuxTest("test_tmux_windowExists_uses_exact_match_not_substring", assert_tmux_windowExists_uses_exact_match_not_substring);
}

// weak test (3): checks only the arguments a mocked internal helper receives

function registerPaneHasTitleTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_paneHasTitle_returns_zero_when_title_appears_in_listed_panes", assert_tmux_paneHasTitle_returns_zero_when_title_appears_in_listed_panes);
    registerTmuxTest("test_tmux_paneHasTitle_returns_one_when_title_not_in_listed_panes", assert_tmux_paneHasTitle_returns_one_when_title_not_in_listed_panes);
    registerTmuxTest("test_tmux_paneHasTitle_uses_exact_match_not_substring", assert_tmux_paneHasTitle_uses_exact_match_not_substring);
}

// weak test (3): checks only the arguments and argument count a mocked internal helper receives

describe("tmux_windowExists", registerWindowExistsTests);
describe("tmux_paneHasTitle", registerPaneHasTitleTests);
