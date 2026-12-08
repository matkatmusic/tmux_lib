import { describe, expect, spyOn } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { buildIter, registerTmuxTest } from "./testTmuxLibHelpersA.ts";
import { collectSentKeys, getTrustYesScreen, getCaptureStreams, buildPyLambda, installTestHooks } from "./testTmuxLibHelpersC.ts";

function waitWithoutSleeping(_s: number): void {}

function setCapturePaneStubWithScreen(screen: string): void {
    function getScreen(_p: string, _l?: number): string {
        return screen;
    }
    spyOn(tmux_lib, "tmux_capturePane").mockImplementation(buildPyLambda(1, 2, getScreen));
}

function executeWaitForClaudeReadinessOnPaneThree(): number {
    return tmux_lib.tmux_waitForClaudeReadiness("%3");
}

function assert_tmux_waitForClaudeReadiness_answers_dialog_instead_of_treating_glyph_as_ready(): void {
    const keys: string[] = collectSentKeys();
    const sleeps: number[] = [];
    function collectSleep(s: number): void {
        sleeps.push(s);
    }
    const seq: () => string = buildIter([getTrustYesScreen(), "❯ ready"]);
    spyOn(tmux_lib, "tmux_capturePane").mockImplementation(buildPyLambda(1, 2, seq));
    spyOn(tmux_lib, "sleep").mockImplementation(buildPyLambda(1, 1, collectSleep));
    expect(tmux_lib.tmux_waitForClaudeReadiness("%3")).toBe(0);
    expect(keys).toEqual(["%3:Enter"]);
    expect(sleeps).toEqual([2]);
}

function assert_tmux_waitForClaudeReadiness_throws_on_login_screens(): void {
    collectSentKeys();
    spyOn(tmux_lib, "sleep").mockImplementation(buildPyLambda(1, 1, waitWithoutSleeping));
    for (const screen of ["Please run /login", "Select login method:"]) {
        setCapturePaneStubWithScreen(screen);
        expect(executeWaitForClaudeReadinessOnPaneThree).toThrow(/signed out.*%3/);
    }
}

function assert_tmux_waitForClaudeReadiness_uses_given_poll_count_interval_and_dialog_wait(): void {
    collectSentKeys();
    const sleeps: number[] = [];
    function collectSleep(s: number): void {
        sleeps.push(s);
    }
    const seq: () => string = buildIter(["boot", "Esc to cancel", "boot"]);
    spyOn(tmux_lib, "tmux_capturePane").mockImplementation(buildPyLambda(1, 2, seq));
    spyOn(tmux_lib, "sleep").mockImplementation(buildPyLambda(1, 1, collectSleep));
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    expect(tmux_lib.tmux_waitForClaudeReadiness("%3", 0.75, 0.25, 7)).toBe(1);
    expect(sleeps).toEqual([0.25, 7, 0.25]);
    expect(streams.err()).toContain("timed out");
}

function registerWaitForClaudeReadinessTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_waitForClaudeReadiness_answers_dialog_instead_of_treating_glyph_as_ready", assert_tmux_waitForClaudeReadiness_answers_dialog_instead_of_treating_glyph_as_ready);
    registerTmuxTest("test_tmux_waitForClaudeReadiness_throws_on_login_screens", assert_tmux_waitForClaudeReadiness_throws_on_login_screens);
    registerTmuxTest("test_tmux_waitForClaudeReadiness_uses_given_poll_count_interval_and_dialog_wait", assert_tmux_waitForClaudeReadiness_uses_given_poll_count_interval_and_dialog_wait);
}

describe("tmux_waitForClaudeReadiness", registerWaitForClaudeReadinessTests);
