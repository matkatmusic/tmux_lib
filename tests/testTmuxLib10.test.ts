import { describe, expect, spyOn } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { getReadyGlyph, buildIter, registerTmuxTest } from "./testTmuxLibHelpersA.ts";
import { getCaptureStreams, buildPyLambda, installTestHooks } from "./testTmuxLibHelpersC.ts";

function executeNothingWithSeconds(_s: number): void {}

function getReadyScreen(_pid: string, _lines?: number): string {
    return `banner\n${getReadyGlyph()} ready\n`;
}

function getLoadingScreen(_pid: string, _lines?: number): string {
    return "still loading";
}

function triggerTransientCaptureError(_pid: string, _lines?: number): string {
    throw new Error("transient");
}

function installSleepCollector(sleep_calls: number[]): void {
    function collectSleepCall(s: number): void {
        sleep_calls.push(s);
    }
    spyOn(tmux_lib, "sleep").mockImplementation(buildPyLambda(1, 1, collectSleepCall));
}

function assert_tmux_waitForClaudeReadiness_returns_zero_when_glyph_present_immediately(): void {
    const sleep_calls: number[] = [];
    spyOn(tmux_lib, "tmux_capturePane").mockImplementation(buildPyLambda(1, 2, getReadyScreen));
    installSleepCollector(sleep_calls);
    const rc: number = tmux_lib.tmux_waitForClaudeReadiness("%42", 1);
    expect(rc).toBe(0);
    expect(sleep_calls).toEqual([]);
}

function assert_tmux_waitForClaudeReadiness_returns_one_on_timeout_and_logs_stderr(): void {
    const sleep_calls: number[] = [];
    spyOn(tmux_lib, "tmux_capturePane").mockImplementation(buildPyLambda(1, 2, getLoadingScreen));
    installSleepCollector(sleep_calls);
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    const rc: number = tmux_lib.tmux_waitForClaudeReadiness("%7", 2);
    const err: string = streams.err();
    expect(rc).toBe(1);
    expect(sleep_calls).toEqual([1, 1]);
    expect(err).toContain("tmux_waitForClaudeReadiness");
    expect(err).toContain("timed out");
    expect(err).toContain("%7");
}

function assert_tmux_waitForClaudeReadiness_polls_until_ready(): void {
    const seq: () => string = buildIter(["boot", "starting", `${getReadyGlyph()}`]);
    const sleep_count: { n: number } = { n: 0 };
    function getNextScreen(_pid: string, _lines?: number): string {
        return seq();
    }
    function countSleepCall(_s: number): void {
        sleep_count.n += 1;
    }
    spyOn(tmux_lib, "tmux_capturePane").mockImplementation(buildPyLambda(1, 2, getNextScreen));
    spyOn(tmux_lib, "sleep").mockImplementation(buildPyLambda(1, 1, countSleepCall));
    const rc: number = tmux_lib.tmux_waitForClaudeReadiness("%1", 5);
    expect(rc).toBe(0);
    expect(sleep_count.n).toBe(2);
}

function assert_tmux_waitForClaudeReadiness_lets_capture_errors_throw(): void {
    spyOn(tmux_lib, "tmux_capturePane").mockImplementation(buildPyLambda(1, 2, triggerTransientCaptureError));
    spyOn(tmux_lib, "sleep").mockImplementation(buildPyLambda(1, 1, executeNothingWithSeconds));
    function waitForReadinessOnPane(): number {
        return tmux_lib.tmux_waitForClaudeReadiness("%9", 2);
    }
    expect(waitForReadinessOnPane).toThrow("transient");
}

function assert_tmux_waitForClaudeReadiness_default_poll_count_is_120(): void {
    const attempts: { n: number } = { n: 0 };
    function getEmptyScreenAndCountAttempt(_pid: string, _lines?: number): string {
        attempts.n += 1;
        return "";
    }
    spyOn(tmux_lib, "tmux_capturePane").mockImplementation(buildPyLambda(1, 2, getEmptyScreenAndCountAttempt));
    spyOn(tmux_lib, "sleep").mockImplementation(buildPyLambda(1, 1, executeNothingWithSeconds));
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    const rc: number = tmux_lib.tmux_waitForClaudeReadiness("%2");
    expect(rc).toBe(1);
    expect(attempts.n).toBe(120);
    streams.err();
}

function assert_tmux_waitForClaudeReadiness_captures_the_visible_screen_of_the_pane(): void {
    const seen: [string, number | undefined][] = [];
    function getReadyGlyphAndCollectCall(pid: string, lines: number | undefined = undefined): string {
        seen.push([pid, lines]);
        return getReadyGlyph();
    }
    spyOn(tmux_lib, "tmux_capturePane").mockImplementation(buildPyLambda(1, 2, getReadyGlyphAndCollectCall));
    spyOn(tmux_lib, "sleep").mockImplementation(buildPyLambda(1, 1, executeNothingWithSeconds));
    tmux_lib.tmux_waitForClaudeReadiness("%55", 1);
    expect(seen).toEqual([["%55", undefined]]);
}

function registerWaitForClaudeReadinessTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_waitForClaudeReadiness_returns_zero_when_glyph_present_immediately", assert_tmux_waitForClaudeReadiness_returns_zero_when_glyph_present_immediately);
    registerTmuxTest("test_tmux_waitForClaudeReadiness_returns_one_on_timeout_and_logs_stderr", assert_tmux_waitForClaudeReadiness_returns_one_on_timeout_and_logs_stderr);
    registerTmuxTest("test_tmux_waitForClaudeReadiness_polls_until_ready", assert_tmux_waitForClaudeReadiness_polls_until_ready);
    registerTmuxTest("test_tmux_waitForClaudeReadiness_lets_capture_errors_throw", assert_tmux_waitForClaudeReadiness_lets_capture_errors_throw);
    registerTmuxTest("test_tmux_waitForClaudeReadiness_default_poll_count_is_120", assert_tmux_waitForClaudeReadiness_default_poll_count_is_120);
    registerTmuxTest("test_tmux_waitForClaudeReadiness_captures_the_visible_screen_of_the_pane", assert_tmux_waitForClaudeReadiness_captures_the_visible_screen_of_the_pane);
}

describe("tmux_waitForClaudeReadiness", registerWaitForClaudeReadinessTests);
