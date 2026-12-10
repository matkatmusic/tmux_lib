import { describe, expect, spyOn } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { setStubRun, registerTmuxTest } from "./testTmuxLibHelpersA.ts";
import { getCaptureStreams, installTestHooks } from "./testTmuxLibHelpersC.ts";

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

function registerSetOptionTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_setOptionForTarget_passes_target_flag_then_target_then_name_then_value_to_tmux_setOption", assert_tmux_setOptionForTarget_passes_target_flag_then_target_then_name_then_value_to_tmux_setOption);
    registerTmuxTest("test_tmux_setOptionForTarget_returns_the_exit_code_from_tmux_setOption", assert_tmux_setOptionForTarget_returns_the_exit_code_from_tmux_setOption);
    registerTmuxTest("test_tmux_setOptionGlobally_passes_dash_g_flag_then_name_then_value_to_tmux_setOption", assert_tmux_setOptionGlobally_passes_dash_g_flag_then_name_then_value_to_tmux_setOption);
    registerTmuxTest("test_tmux_setOptionGlobally_returns_the_exit_code_from_tmux_setOption", assert_tmux_setOptionGlobally_returns_the_exit_code_from_tmux_setOption);
    registerTmuxTest("test_tmux_setOptionForWindow_passes_dash_w_then_dash_t_then_target_then_name_then_value_to_tmux_setOption", assert_tmux_setOptionForWindow_passes_dash_w_then_dash_t_then_target_then_name_then_value_to_tmux_setOption);
    registerTmuxTest("test_tmux_setOptionForWindow_returns_the_exit_code_from_tmux_setOption", assert_tmux_setOptionForWindow_returns_the_exit_code_from_tmux_setOption);
}

function registerSelectPaneTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_selectPane_invokes_tmux_select_pane_with_dash_t_target", assert_tmux_selectPane_invokes_tmux_select_pane_with_dash_t_target);
    registerTmuxTest("test_tmux_selectPane_returns_zero_on_success", assert_tmux_selectPane_returns_zero_on_success);
    registerTmuxTest("test_tmux_selectPane_returns_nonzero_and_logs_caller_when_select_fails", assert_tmux_selectPane_returns_nonzero_and_logs_caller_when_select_fails);
}

describe("tmux_setOption variants", registerSetOptionTests);
describe("tmux_selectPane", registerSelectPaneTests);
