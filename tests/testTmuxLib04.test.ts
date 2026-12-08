import { describe, expect, spyOn } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { setStubRun, test } from "./testTmuxLibHelpersA.ts";
import { getCaptureStreams, buildPyLambda, installTestHooks } from "./testTmuxLibHelpersC.ts";

function getFortyTwo(): number {
    return 42;
}

function assert_tmux_setOptionForTarget_passes_target_flag_then_target_then_name_then_value_to_tmux_setOption(): void {
    const captured_args: { args: string[] | undefined } = { args: undefined };
    function collectSetOptionArgs(...args: string[]): number {
        captured_args.args = args;
        return 0;
    }
    spyOn(tmux_lib, "tmux_setOption").mockImplementation(collectSetOptionArgs);
    tmux_lib.tmux_setOptionForTarget("mysession", "status", "on");
    expect(captured_args.args).toEqual(["-t", "mysession", "status", "on"]);
}

function assert_tmux_setOptionForTarget_returns_the_exit_code_from_tmux_setOption(): void {
    spyOn(tmux_lib, "tmux_setOption").mockImplementation(getFortyTwo);
    const result: number = tmux_lib.tmux_setOptionForTarget("win0", "remain-on-exit", "off");
    expect(result).toBe(42);
}

function assert_tmux_setOptionGlobally_passes_dash_g_flag_then_name_then_value_to_tmux_setOption(): void {
    const captured_args: { args: string[] | undefined } = { args: undefined };
    function collectSetOptionArgs(...args: string[]): number {
        captured_args.args = args;
        return 0;
    }
    spyOn(tmux_lib, "tmux_setOption").mockImplementation(collectSetOptionArgs);
    tmux_lib.tmux_setOptionGlobally("status-interval", "5");
    expect(captured_args.args).toEqual(["-g", "status-interval", "5"]);
}

function assert_tmux_setOptionGlobally_returns_the_exit_code_from_tmux_setOption(): void {
    spyOn(tmux_lib, "tmux_setOption").mockImplementation(getFortyTwo);
    const result: number = tmux_lib.tmux_setOptionGlobally("foo", "bar");
    expect(result).toBe(42);
}

function assert_tmux_setOptionForWindow_passes_dash_w_then_dash_t_then_target_then_name_then_value_to_tmux_setOption(): void {
    const captured: { args: string[] | undefined } = { args: undefined };
    function collectSetOptionArgs(...args: string[]): number {
        captured.args = args;
        return 0;
    }
    spyOn(tmux_lib, "tmux_setOption").mockImplementation(collectSetOptionArgs);
    tmux_lib.tmux_setOptionForWindow("mywin", "remain-on-exit", "on");
    expect(captured.args).toEqual(["-w", "-t", "mywin", "remain-on-exit", "on"]);
}

function assert_tmux_setOptionForWindow_returns_the_exit_code_from_tmux_setOption(): void {
    spyOn(tmux_lib, "tmux_setOption").mockImplementation(getFortyTwo);
    const result: number = tmux_lib.tmux_setOptionForWindow("win", "opt", "val");
    expect(result).toBe(42);
}

function assert_tmux_selectPane_invokes_tmux_select_pane_with_dash_t_target(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    tmux_lib.tmux_selectPane("sess:0.1");
    expect(calls).toEqual([["tmux", "select-pane", "-t", "sess:0.1"]]);
}

function assert_tmux_selectPane_returns_zero_on_success(): void {
    setStubRun(0);
    expect(tmux_lib.tmux_selectPane("good-target")).toBe(0);
}

function assert_tmux_selectPane_returns_nonzero_and_logs_caller_when_select_fails(): void {
    setStubRun(1, "", "can't find pane");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    function executeSelectPaneAsCaller(): number {
        const callerRc: number = tmux_lib.tmux_selectPane("missing");
        return callerRc;
    }
    const rc: number = executeSelectPaneAsCaller();
    const err: string = streams.err();
    expect(rc).toBe(1);
    expect(err).toContain("executeSelectPaneAsCaller");
    expect(err).toContain("can't find pane");
}

function assert_tmux_setPaneTitle_invokes_tmux_select_pane_with_dash_t_target_and_dash_T_title(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    tmux_lib.tmux_setPaneTitle("%42", "my-title");
    expect(calls).toEqual([["tmux", "select-pane", "-t", "%42", "-T", "my-title"]]);
}

function assert_tmux_setPaneTitle_returns_zero_on_success(): void {
    setStubRun(0);
    expect(tmux_lib.tmux_setPaneTitle("%0", "title")).toBe(0);
}

function assert_tmux_setPaneTitle_returns_nonzero_and_logs_caller_when_target_missing(): void {
    setStubRun(1, "", "can't find pane");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    function executeSetPaneTitleAsCaller(): number {
        const callerRc: number = tmux_lib.tmux_setPaneTitle("%999", "x");
        return callerRc;
    }
    const rc: number = executeSetPaneTitleAsCaller();
    const err: string = streams.err();
    expect(rc).toBe(1);
    expect(err).toContain("[executeSetPaneTitleAsCaller]");
    expect(err).toContain("can't find pane");
}

function assert_tmux_selectLayout_invokes_tmux_select_layout_with_dash_t_target_then_layout_name(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    tmux_lib.tmux_selectLayout("session:0.0", "tiled");
    expect(calls).toEqual([["tmux", "select-layout", "-t", "session:0.0", "tiled"]]);
}

function assert_tmux_selectLayout_returns_zero_on_success(): void {
    setStubRun(0);
    expect(tmux_lib.tmux_selectLayout("sess:0", "even-horizontal")).toBe(0);
}

function assert_tmux_selectLayout_returns_nonzero_and_logs_caller_when_layout_invalid(): void {
    setStubRun(1, "", "invalid layout: bogus");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    function executeSelectLayoutAsCaller(): number {
        const callerRc: number = tmux_lib.tmux_selectLayout("sess:0", "bogus");
        return callerRc;
    }
    const rc: number = executeSelectLayoutAsCaller();
    const err: string = streams.err();
    expect(rc).toBe(1);
    expect(err).toContain("executeSelectLayoutAsCaller");
    expect(err).toContain("tmux select-layout -t sess:0 bogus");
    expect(err).toContain("invalid layout: bogus");
}

function assert_tmux_retile_invokes_tmux_selectLayout_with_tiled_for_the_given_target(): void {
    const calls: string[][] = [];
    function collectSelectLayoutCall(target: string, layout: string): number {
        calls.push([target, layout]);
        return 0;
    }
    spyOn(tmux_lib, "tmux_selectLayout").mockImplementation(buildPyLambda(2, 2, collectSelectLayoutCall));
    tmux_lib.tmux_retile("session:1");
    expect(calls).toEqual([["session:1", "tiled"]]);
}

function assert_tmux_retile_returns_the_exit_code_from_tmux_selectLayout(): void {
    spyOn(tmux_lib, "tmux_selectLayout").mockImplementation(getFortyTwo);
    expect(tmux_lib.tmux_retile("any-target")).toBe(42);
}

function registerSetOptionTests(): void {
    installTestHooks();
    test("test_tmux_setOptionForTarget_passes_target_flag_then_target_then_name_then_value_to_tmux_setOption", assert_tmux_setOptionForTarget_passes_target_flag_then_target_then_name_then_value_to_tmux_setOption);
    test("test_tmux_setOptionForTarget_returns_the_exit_code_from_tmux_setOption", assert_tmux_setOptionForTarget_returns_the_exit_code_from_tmux_setOption);
    test("test_tmux_setOptionGlobally_passes_dash_g_flag_then_name_then_value_to_tmux_setOption", assert_tmux_setOptionGlobally_passes_dash_g_flag_then_name_then_value_to_tmux_setOption);
    test("test_tmux_setOptionGlobally_returns_the_exit_code_from_tmux_setOption", assert_tmux_setOptionGlobally_returns_the_exit_code_from_tmux_setOption);
    test("test_tmux_setOptionForWindow_passes_dash_w_then_dash_t_then_target_then_name_then_value_to_tmux_setOption", assert_tmux_setOptionForWindow_passes_dash_w_then_dash_t_then_target_then_name_then_value_to_tmux_setOption);
    test("test_tmux_setOptionForWindow_returns_the_exit_code_from_tmux_setOption", assert_tmux_setOptionForWindow_returns_the_exit_code_from_tmux_setOption);
}

function registerSelectPaneTests(): void {
    installTestHooks();
    test("test_tmux_selectPane_invokes_tmux_select_pane_with_dash_t_target", assert_tmux_selectPane_invokes_tmux_select_pane_with_dash_t_target);
    test("test_tmux_selectPane_returns_zero_on_success", assert_tmux_selectPane_returns_zero_on_success);
    test("test_tmux_selectPane_returns_nonzero_and_logs_caller_when_select_fails", assert_tmux_selectPane_returns_nonzero_and_logs_caller_when_select_fails);
}

function registerSetPaneTitleTests(): void {
    installTestHooks();
    test("test_tmux_setPaneTitle_invokes_tmux_select_pane_with_dash_t_target_and_dash_T_title", assert_tmux_setPaneTitle_invokes_tmux_select_pane_with_dash_t_target_and_dash_T_title);
    test("test_tmux_setPaneTitle_returns_zero_on_success", assert_tmux_setPaneTitle_returns_zero_on_success);
    test("test_tmux_setPaneTitle_returns_nonzero_and_logs_caller_when_target_missing", assert_tmux_setPaneTitle_returns_nonzero_and_logs_caller_when_target_missing);
}

function registerSelectLayoutTests(): void {
    installTestHooks();
    test("test_tmux_selectLayout_invokes_tmux_select_layout_with_dash_t_target_then_layout_name", assert_tmux_selectLayout_invokes_tmux_select_layout_with_dash_t_target_then_layout_name);
    test("test_tmux_selectLayout_returns_zero_on_success", assert_tmux_selectLayout_returns_zero_on_success);
    test("test_tmux_selectLayout_returns_nonzero_and_logs_caller_when_layout_invalid", assert_tmux_selectLayout_returns_nonzero_and_logs_caller_when_layout_invalid);
}

function registerRetileTests(): void {
    installTestHooks();
    test("test_tmux_retile_invokes_tmux_selectLayout_with_tiled_for_the_given_target", assert_tmux_retile_invokes_tmux_selectLayout_with_tiled_for_the_given_target);
    test("test_tmux_retile_returns_the_exit_code_from_tmux_selectLayout", assert_tmux_retile_returns_the_exit_code_from_tmux_selectLayout);
}

describe("tmux_setOption variants", registerSetOptionTests);
describe("tmux_selectPane", registerSelectPaneTests);
describe("tmux_setPaneTitle", registerSetPaneTitleTests);
describe("tmux_selectLayout", registerSelectLayoutTests);
describe("tmux_retile", registerRetileTests);
