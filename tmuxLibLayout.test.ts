import { describe, expect, test } from "bun:test";
import { tmux_lib } from "./tmuxLib.ts";
import { tmux_lib_internal } from "./tmuxLibInternal.ts";
import { getTmuxLibLayout } from "./tmuxLibLayout.ts";
import { setStubRun } from "./tests/testTmuxLibHelpersA.ts";
import { installTestHooks } from "./tests/testTmuxLibHelpersC.ts";

function splitWindowWithInvalidDirection(): number {
    return getTmuxLibLayout().tmux_splitWindow("w", "x");
}

function assert_tmux_splitWindow_throws_ValueError_for_a_direction_other_than_h_or_v(): void {
    expect(splitWindowWithInvalidDirection).toThrow(tmux_lib_internal.ValueError);
}

function assert_tmux_retile_selects_the_tiled_layout(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    expect(tmux_lib.tmux_retile("w")).toBe(0);
    expect(calls).toEqual([["tmux", "select-layout", "-t", "w", "tiled"]]);
}

function assert_tmux_splitWorkerPane_returns_the_stripped_pane_id(): void {
    setStubRun(0, " %7\n");
    expect(tmux_lib.tmux_splitWorkerPane("w", "/tmp", "sleep 1")).toBe("%7");
}

function registerLayoutTests(): void {
    installTestHooks();
    test("tmux_splitWindow_throws_ValueError_for_a_direction_other_than_h_or_v", assert_tmux_splitWindow_throws_ValueError_for_a_direction_other_than_h_or_v);
    test("tmux_retile_selects_the_tiled_layout", assert_tmux_retile_selects_the_tiled_layout);
    test("tmux_splitWorkerPane_returns_the_stripped_pane_id", assert_tmux_splitWorkerPane_returns_the_stripped_pane_id);
}

describe("tmuxLibLayout", registerLayoutTests);
