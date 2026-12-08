import { describe, expect, spyOn } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { tmux_lib_internal, type RunResult } from "../tmuxLibInternal.ts";
import { wrapFakeRun, setStubRun, test } from "./testTmuxLibHelpersA.ts";
import { getCaptureStreams, buildPyLambda, installTestHooks } from "./testTmuxLibHelpersC.ts";

function getZero(): number {
    return 0;
}

function getOne(): number {
    return 1;
}

function getNoPaneId(): string | undefined {
    return undefined;
}

function getFortyTwoPaneId(): string | undefined {
    return "%42";
}

function assert_tmux_splitWindow_invokes_tmux_split_window_with_dash_h_for_horizontal(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    tmux_lib.tmux_splitWindow("s1", "h");
    expect(calls).toEqual([["tmux", "split-window", "-h", "-t", "s1"]]);
}

function assert_tmux_splitWindow_invokes_tmux_split_window_with_dash_v_for_vertical(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    tmux_lib.tmux_splitWindow("win:0", "v");
    expect(calls).toEqual([["tmux", "split-window", "-v", "-t", "win:0"]]);
}

function assert_tmux_splitWindow_returns_zero_on_success(): void {
    setStubRun(0);
    expect(tmux_lib.tmux_splitWindow("s1", "h")).toBe(0);
}

function assert_tmux_splitWindow_returns_nonzero_and_logs_caller_when_split_fails(): void {
    setStubRun(1, "", "no such target");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    function executeSplitWindowAsCaller(): number {
        const callerRc: number = tmux_lib.tmux_splitWindow("missing", "h");
        return callerRc;
    }
    const rc: number = executeSplitWindowAsCaller();
    const err: string = streams.err();
    expect(rc).toBe(1);
    expect(err).toContain("tmux split-window -h -t missing");
    expect(err).toContain("executeSplitWindowAsCaller");
}

function assert_tmux_splitWindow_raises_ValueError_for_invalid_direction(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    function executeSplitWindowWithInvalidDirection(): number {
        return tmux_lib.tmux_splitWindow("s1", "x");
    }
    expect(executeSplitWindowWithInvalidDirection).toThrow(tmux_lib_internal.ValueError);
    expect(executeSplitWindowWithInvalidDirection).toThrow("direction must be 'h' or 'v'");
    expect(calls).toEqual([]);
}

function assert_commandHasFlagAndValue(cmd: string[], flag: string, value: string): void {
    const hasFlag: boolean = cmd.includes(flag);
    const hasValue: boolean = cmd.includes(value);
    expect(hasFlag).toBe(true);
    expect(hasValue).toBe(true);
}

function assert_splitWorkerPaneCommandHasExpectedFlags(cmd: string[]): void {
    assert_commandHasFlagAndValue(cmd, "-t", "sess:win");
    assert_commandHasFlagAndValue(cmd, "-c", "/tmp/work");
    expect(cmd).toContain("-P");
    assert_commandHasFlagAndValue(cmd, "-F", "#{pane_id}");
    expect(cmd).toContain("sleep 1");
}

function assert_tmux_splitWorkerPane_returns_pane_id_on_success(): void {
    const captured: { cmd: string[]; options: object | undefined } = { cmd: [], options: undefined };
    function collectCmdAndOptions(cmd: string[], options: object): RunResult {
        captured.cmd = [...cmd];
        captured.options = options;
        return { returncode: 0, stdout: "%42\n", stderr: "" };
    }
    spyOn(tmux_lib, "run").mockImplementation(wrapFakeRun(buildPyLambda(2, 2, collectCmdAndOptions)));
    const result: string | undefined = tmux_lib.tmux_splitWorkerPane("sess:win", "/tmp/work", "sleep 1");
    expect(result).toBe("%42");
    expect(captured.options).toEqual({ capture_output: true, text: true, check: false });
    expect(captured.cmd.slice(0, 2)).toEqual(["tmux", "split-window"]);
    assert_splitWorkerPaneCommandHasExpectedFlags(captured.cmd);
}

function assert_tmux_splitWorkerPane_returns_None_when_tmux_fails(): void {
    setStubRun(1, "", "boom");
    expect(tmux_lib.tmux_splitWorkerPane("sess:win", "/tmp", "cmd")).toBeUndefined();
}

function assert_tmux_splitWorkerPane_returns_None_when_pane_id_blank(): void {
    setStubRun(0, "\n");
    expect(tmux_lib.tmux_splitWorkerPane("sess:win", "/tmp", "cmd")).toBeUndefined();
}

function assert_tmux_splitWorkerPane_logs_caller_attributed_stderr_on_failure(): void {
    setStubRun(1, "", "boom");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    function executeSplitWorkerPaneAsCaller(): void {
        tmux_lib.tmux_splitWorkerPane("s:w", "/tmp", "cmd");
    }
    executeSplitWorkerPaneAsCaller();
    const err: string = streams.err();
    expect(err).toContain("executeSplitWorkerPaneAsCaller");
    expect(err).toContain("tmux split-window -t s:w");
    expect(err).toContain("boom");
}

function assert_tmux_ensureKeepalivePane_returns_early_when_pane_with_title_exists(): void {
    const has_title = spyOn(tmux_lib, "tmux_paneHasTitle").mockImplementation(getZero);
    const split_worker = spyOn(tmux_lib, "tmux_splitWorkerPane").mockImplementation(getNoPaneId);
    const set_title = spyOn(tmux_lib, "tmux_setPaneTitle").mockImplementation(getZero);
    const retile = spyOn(tmux_lib, "tmux_retile").mockImplementation(getZero);
    const result: void = tmux_lib.tmux_ensureKeepalivePane("sess:win", "/tmp", "sleep 9999", "keepalive");
    expect(result).toBeUndefined();
    expect(has_title.mock.calls).toEqual([["sess:win", "keepalive"]]);
    expect(split_worker).not.toHaveBeenCalled();
    expect(set_title).not.toHaveBeenCalled();
    expect(retile).not.toHaveBeenCalled();
}

function assert_tmux_ensureKeepalivePane_creates_pane_sets_title_and_retiles_when_absent(): void {
    spyOn(tmux_lib, "tmux_paneHasTitle").mockImplementation(getOne);
    const split_worker = spyOn(tmux_lib, "tmux_splitWorkerPane").mockImplementation(getFortyTwoPaneId);
    const set_title = spyOn(tmux_lib, "tmux_setPaneTitle").mockImplementation(getZero);
    const retile = spyOn(tmux_lib, "tmux_retile").mockImplementation(getZero);
    tmux_lib.tmux_ensureKeepalivePane("sess:win", "/work", "sleep 9999", "keepalive");
    expect(split_worker.mock.calls).toEqual([["sess:win", "/work", "sleep 9999"]]);
    expect(set_title.mock.calls).toEqual([["%42", "keepalive"]]);
    expect(retile.mock.calls).toEqual([["sess:win"]]);
}

function assert_tmux_ensureKeepalivePane_skips_set_title_when_split_returns_none(): void {
    spyOn(tmux_lib, "tmux_paneHasTitle").mockImplementation(getOne);
    const split_worker = spyOn(tmux_lib, "tmux_splitWorkerPane").mockImplementation(getNoPaneId);
    const set_title = spyOn(tmux_lib, "tmux_setPaneTitle").mockImplementation(getZero);
    const retile = spyOn(tmux_lib, "tmux_retile").mockImplementation(getZero);
    tmux_lib.tmux_ensureKeepalivePane("sess:win", "/work", "sleep 9999", "keepalive");
    expect(split_worker.mock.calls).toEqual([["sess:win", "/work", "sleep 9999"]]);
    expect(set_title).not.toHaveBeenCalled();
    expect(retile.mock.calls).toEqual([["sess:win"]]);
}

function registerSplitWindowTests(): void {
    installTestHooks();
    test("test_tmux_splitWindow_invokes_tmux_split_window_with_dash_h_for_horizontal", assert_tmux_splitWindow_invokes_tmux_split_window_with_dash_h_for_horizontal);
    test("test_tmux_splitWindow_invokes_tmux_split_window_with_dash_v_for_vertical", assert_tmux_splitWindow_invokes_tmux_split_window_with_dash_v_for_vertical);
    test("test_tmux_splitWindow_returns_zero_on_success", assert_tmux_splitWindow_returns_zero_on_success);
    test("test_tmux_splitWindow_returns_nonzero_and_logs_caller_when_split_fails", assert_tmux_splitWindow_returns_nonzero_and_logs_caller_when_split_fails);
    test("test_tmux_splitWindow_raises_ValueError_for_invalid_direction", assert_tmux_splitWindow_raises_ValueError_for_invalid_direction);
}

function registerSplitWorkerPaneTests(): void {
    installTestHooks();
    test("test_tmux_splitWorkerPane_returns_pane_id_on_success", assert_tmux_splitWorkerPane_returns_pane_id_on_success);
    test("test_tmux_splitWorkerPane_returns_None_when_tmux_fails", assert_tmux_splitWorkerPane_returns_None_when_tmux_fails);
    test("test_tmux_splitWorkerPane_returns_None_when_pane_id_blank", assert_tmux_splitWorkerPane_returns_None_when_pane_id_blank);
    test("test_tmux_splitWorkerPane_logs_caller_attributed_stderr_on_failure", assert_tmux_splitWorkerPane_logs_caller_attributed_stderr_on_failure);
}

function registerEnsureKeepalivePaneTests(): void {
    installTestHooks();
    test("test_tmux_ensureKeepalivePane_returns_early_when_pane_with_title_exists", assert_tmux_ensureKeepalivePane_returns_early_when_pane_with_title_exists);
    test("test_tmux_ensureKeepalivePane_creates_pane_sets_title_and_retiles_when_absent", assert_tmux_ensureKeepalivePane_creates_pane_sets_title_and_retiles_when_absent);
    test("test_tmux_ensureKeepalivePane_skips_set_title_when_split_returns_none", assert_tmux_ensureKeepalivePane_skips_set_title_when_split_returns_none);
}

describe("tmux_splitWindow", registerSplitWindowTests);
describe("tmux_splitWorkerPane", registerSplitWorkerPaneTests);
describe("tmux_ensureKeepalivePane", registerEnsureKeepalivePaneTests);
