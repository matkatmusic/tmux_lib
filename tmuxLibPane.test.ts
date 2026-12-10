import { describe, expect, test } from "bun:test";
import { tmux_lib } from "./tmuxLib.ts";
import { getTmuxLibPane } from "./tmuxLibPane.ts";
import { setStubRun } from "./tests/testTmuxLibHelpersA.ts";
import { installTestHooks } from "./tests/testTmuxLibHelpersC.ts";

function assert_tmux_killPane_runs_kill_pane_for_the_target(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    expect(getTmuxLibPane().tmux_killPane("%1")).toBe(0);
    expect(calls).toEqual([["tmux", "kill-pane", "-t", "%1"]]);
}

function assert_tmux_capturePane_returns_stdout_and_adds_scrollback(): void {
    const calls: string[][] = [];
    setStubRun(0, "screen", "", calls);
    expect(tmux_lib.tmux_capturePane("%1", 5)).toBe("screen");
    expect(calls).toEqual([["tmux", "capture-pane", "-p", "-t", "%1", "-S", "-5"]]);
}

function registerPaneTests(): void {
    installTestHooks();
    test("tmux_killPane_runs_kill_pane_for_the_target", assert_tmux_killPane_runs_kill_pane_for_the_target);
    test("tmux_capturePane_returns_stdout_and_adds_scrollback", assert_tmux_capturePane_returns_stdout_and_adds_scrollback);
}

describe("tmuxLibPane", registerPaneTests);
