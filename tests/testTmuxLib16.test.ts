import { afterEach, describe, expect, setSystemTime, spyOn } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { registerTmuxTest } from "./testTmuxLibHelpersA.ts";
import { buildPyLambda, installTestHooks } from "./testTmuxLibHelpersC.ts";

function resetSystemClock(): void {
    setSystemTime();
}

function getBusyPattern(): RegExp {
    return /^\S \w+…|…\s*\(\d+[ms]|esc to interrupt/m;
}

// Fakes sleep so it moves the clock; returns the recorded sleep lengths.
function installFakeClock(): number[] {
    const sleeps: number[] = [];
    function moveClockBySleep(s: number): void {
        sleeps.push(s);
        setSystemTime(new Date(Date.now() + s * 1000));
    }
    setSystemTime(new Date(1_000_000));
    spyOn(tmux_lib, "sleep").mockImplementation(buildPyLambda(1, 1, moveClockBySleep));
    return sleeps;
}

// Fakes capture: one screen per poll, the last one repeats. Records the pane asked for.
function installFakeScreens(screens: string[]): string[] {
    const panes: string[] = [];
    function collectPaneAndGetScreen(pane: string, _l?: number): string {
        panes.push(pane);
        return screens[Math.min(panes.length - 1, screens.length - 1)]!;
    }
    spyOn(tmux_lib, "tmux_capturePane").mockImplementation(buildPyLambda(1, 2, collectPaneAndGetScreen));
    return panes;
}

function installFakeKeys(): string[] {
    const keys: string[] = [];
    function collectSendEnter(pane: string): number {
        keys.push(`${pane}:Enter`);
        return 0;
    }
    spyOn(tmux_lib, "tmux_sendEnter").mockImplementation(buildPyLambda(1, 1, collectSendEnter));
    return keys;
}

function buildActivityOnPolls(...polls: number[]): () => boolean {
    let count: number = 0;
    function countPollAndCheckActivity(): boolean {
        count += 1;
        return polls.includes(count);
    }
    return countPollAndCheckActivity;
}

function executeWaitForTurnEndWithoutSettling(): unknown {
    return tmux_lib.tmux_waitForTurnEnd("%3", getBusyPattern(), 2, 5, buildActivityOnPolls());
}

function assert_tmux_waitForTurnEnd_returns_after_quiet_for_the_settle_time(): void {
    const sleeps: number[] = installFakeClock();
    const panes: string[] = installFakeScreens(["✻ Thinking…", "✻ Thinking…", "idle"]);
    expect(tmux_lib.tmux_waitForTurnEnd("%3", getBusyPattern(), 2, 60, buildActivityOnPolls(1))).toBeUndefined();
    expect(sleeps).toEqual([0.5, 0.5, 0.5, 0.5, 0.5, 0.5]);
    expect(new Set(panes)).toEqual(new Set(["%3"]));
}

function assert_tmux_waitForTurnEnd_restarts_the_quiet_timer_on_new_activity(): void {
    const sleeps: number[] = installFakeClock();
    installFakeScreens(["idle"]);
    tmux_lib.tmux_waitForTurnEnd("%3", getBusyPattern(), 2, 60, buildActivityOnPolls(1, 4));
    expect(sleeps).toHaveLength(7);
}

function assert_tmux_waitForTurnEnd_throws_with_pane_text_when_nothing_settles(): void {
    installFakeClock();
    installFakeScreens(["idle screen"]);
    expect(executeWaitForTurnEndWithoutSettling).toThrow(/did not end in pane %3.*idle screen/s);
}

function assert_tmux_waitForTurnEnd_answers_a_dialog_and_waits_one_second(): void {
    const sleeps: number[] = installFakeClock();
    const keys: string[] = installFakeKeys();
    installFakeScreens(["Pick one\nEsc to cancel", "idle"]);
    tmux_lib.tmux_waitForTurnEnd("%3", getBusyPattern(), 2, 60, buildActivityOnPolls(1));
    expect(keys).toEqual(["%3:Enter"]);
    expect(sleeps).toEqual([1, 0.5, 0.5, 0.5, 0.5]);
}

function assert_tmux_waitForTurnEnd_returns_the_first_watch_regex_match(): void {
    installFakeClock();
    installFakeScreens(["working", "SUB-1 here", "SUB-2 there", "idle"]);
    const found: string | undefined = tmux_lib.tmux_waitForTurnEnd("%3", getBusyPattern(), 1, 60, buildActivityOnPolls(1), /SUB-\d+/);
    expect(found).toBe("SUB-1");
}

function assert_tmux_waitForPaneClose_returns_true_once_the_pane_is_gone(): void {
    const sleeps: number[] = installFakeClock();
    const keys: string[] = installFakeKeys();
    const answers: boolean[] = [true, true, false];
    function getShiftedPaneExistsAnswer(_p: string): boolean {
        return answers.shift()!;
    }
    spyOn(tmux_lib, "tmux_paneExists").mockImplementation(buildPyLambda(1, 1, getShiftedPaneExistsAnswer));
    installFakeScreens(["Esc to cancel"]);
    expect(tmux_lib.tmux_waitForPaneClose("%3", 60)).toBe(true);
    expect(sleeps).toEqual([1, 1]);
    expect(keys).toEqual(["%3:Enter", "%3:Enter"]);
}

function isPaneAlwaysPresent(_p: string): boolean {
    return true;
}

function assert_tmux_waitForPaneClose_returns_false_on_timeout(): void {
    const sleeps: number[] = installFakeClock();
    spyOn(tmux_lib, "tmux_paneExists").mockImplementation(buildPyLambda(1, 1, isPaneAlwaysPresent));
    installFakeScreens(["working"]);
    expect(tmux_lib.tmux_waitForPaneClose("%3", 3)).toBe(false);
    expect(sleeps).toEqual([1, 1, 1]);
}

function registerWaitTests(): void {
    installTestHooks();
    afterEach(resetSystemClock);
    registerTmuxTest("test_tmux_waitForTurnEnd_returns_after_quiet_for_the_settle_time", assert_tmux_waitForTurnEnd_returns_after_quiet_for_the_settle_time);
    registerTmuxTest("test_tmux_waitForTurnEnd_restarts_the_quiet_timer_on_new_activity", assert_tmux_waitForTurnEnd_restarts_the_quiet_timer_on_new_activity);
    registerTmuxTest("test_tmux_waitForTurnEnd_throws_with_pane_text_when_nothing_settles", assert_tmux_waitForTurnEnd_throws_with_pane_text_when_nothing_settles);
    registerTmuxTest("test_tmux_waitForTurnEnd_answers_a_dialog_and_waits_one_second", assert_tmux_waitForTurnEnd_answers_a_dialog_and_waits_one_second);
    registerTmuxTest("test_tmux_waitForTurnEnd_returns_the_first_watch_regex_match", assert_tmux_waitForTurnEnd_returns_the_first_watch_regex_match);
    registerTmuxTest("test_tmux_waitForPaneClose_returns_true_once_the_pane_is_gone", assert_tmux_waitForPaneClose_returns_true_once_the_pane_is_gone);
    registerTmuxTest("test_tmux_waitForPaneClose_returns_false_on_timeout", assert_tmux_waitForPaneClose_returns_false_on_timeout);
}

describe("wait", registerWaitTests);
