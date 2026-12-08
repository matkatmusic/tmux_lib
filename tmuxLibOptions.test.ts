import { describe, expect, test } from "bun:test";
import { tmux_lib } from "./tmuxLib.ts";
import { getTmuxLibOptions } from "./tmuxLibOptions.ts";
import { setStubRun } from "./tests/testTmuxLibHelpersA.ts";
import { installTestHooks } from "./tests/testTmuxLibHelpersC.ts";

function assert_tmux_setOptionGlobally_runs_set_option_with_the_g_flag(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    expect(getTmuxLibOptions().tmux_setOptionGlobally("mouse", "on")).toBe(0);
    expect(calls).toEqual([["tmux", "set-option", "-g", "mouse", "on"]]);
}

function assert_tmux_setOptionForWindow_runs_set_option_with_the_w_and_t_flags(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    expect(tmux_lib.tmux_setOptionForWindow("w:1", "mouse", "on")).toBe(0);
    expect(calls).toEqual([["tmux", "set-option", "-w", "-t", "w:1", "mouse", "on"]]);
}

function assert_tmux_requireVersion_fails_when_the_tmux_version_is_too_old(): void {
    setStubRun(0, "tmux 3.2a\n");
    expect(tmux_lib.tmux_requireVersion("9.0")).toBe(1);
    expect(tmux_lib.tmux_requireVersion("3.0")).toBe(0);
}

function registerOptionsTests(): void {
    installTestHooks();
    test("tmux_setOptionGlobally_runs_set_option_with_the_g_flag", assert_tmux_setOptionGlobally_runs_set_option_with_the_g_flag);
    test("tmux_setOptionForWindow_runs_set_option_with_the_w_and_t_flags", assert_tmux_setOptionForWindow_runs_set_option_with_the_w_and_t_flags);
    test("tmux_requireVersion_fails_when_the_tmux_version_is_too_old", assert_tmux_requireVersion_fails_when_the_tmux_version_is_too_old);
}

describe("tmuxLibOptions", registerOptionsTests);
