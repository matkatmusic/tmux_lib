import { describe, expect, spyOn } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { buildIter, test } from "./testTmuxLibHelpersA.ts";
import { getCaptureStreams, buildPyLambda, installTestHooks } from "./testTmuxLibHelpersC.ts";

function getTrustNoScreen(): string {
    return "Do you trust the files in this folder?\n❯ No, exit\n  Yes\nEsc to cancel";
}

function getTrustYesScreen(): string {
    return "Do you trust the files in this folder?\n❯ 1. Yes\n  2. No, exit";
}

function waitWithoutSleeping(_s: number): void {}

function collectSentKeys(): string[] {
    const keys: string[] = [];
    function collectSendKeys(pane: string, text: string): number {
        keys.push(`${pane}:${text}`);
        return 0;
    }
    function collectSendEnter(pane: string): number {
        keys.push(`${pane}:Enter`);
        return 0;
    }
    spyOn(tmux_lib, "tmux_sendKeys").mockImplementation(buildPyLambda(2, 2, collectSendKeys));
    spyOn(tmux_lib, "tmux_sendEnter").mockImplementation(buildPyLambda(1, 1, collectSendEnter));
    return keys;
}

function stubCapturePaneWithScreen(screen: string): void {
    function getScreen(_p: string, _l?: number): string {
        return screen;
    }
    spyOn(tmux_lib, "tmux_capturePane").mockImplementation(buildPyLambda(1, 2, getScreen));
}

function executeWaitForClaudeReadinessOnPaneThree(): number {
    return tmux_lib.tmux_waitForClaudeReadiness("%3");
}

function assert_tmux_answerDialog_sends_Down_when_trust_prompt_has_No_selected(): void {
    const keys: string[] = collectSentKeys();
    expect(tmux_lib.tmux_answerDialog("%3", getTrustNoScreen())).toBe(true);
    expect(keys).toEqual(["%3:Down"]);
}

function assert_tmux_answerDialog_sends_Enter_for_trust_prompt_with_Yes_selected(): void {
    const keys: string[] = collectSentKeys();
    expect(tmux_lib.tmux_answerDialog("%3", getTrustYesScreen())).toBe(true);
    expect(keys).toEqual(["%3:Enter"]);
}

function assert_tmux_answerDialog_sends_Enter_for_any_Esc_to_cancel_dialog(): void {
    const keys: string[] = collectSentKeys();
    expect(tmux_lib.tmux_answerDialog("%4", "Choose a theme\nEsc to cancel")).toBe(true);
    expect(keys).toEqual(["%4:Enter"]);
}

function assert_tmux_answerDialog_toggles_one_option_then_moves_on_in_a_multi_select_dialog(): void {
    const keys: string[] = collectSentKeys();
    const screen: string = "Which fruits?\n❯ 1. [ ] Apple\n  2. [ ] Banana\n     Submit\nEnter to select · Esc to cancel";
    expect(tmux_lib.tmux_answerDialog("%5", screen)).toBe(true);
    expect(keys).toEqual(["%5:Enter", "%5:Right"]);
}

function assert_tmux_answerDialog_only_moves_on_when_a_multi_select_option_is_already_checked(): void {
    const keys: string[] = collectSentKeys();
    const screen: string = "Which fruits?\n❯ 1. [✔] Apple\n  2. [ ] Banana\n     Submit\nEnter to select · Esc to cancel";
    expect(tmux_lib.tmux_answerDialog("%5", screen)).toBe(true);
    expect(keys).toEqual(["%5:Right"]);
}

function assert_tmux_answerDialog_presses_Enter_on_the_review_screen_that_has_no_Esc_footer(): void {
    const keys: string[] = collectSentKeys();
    const screen: string = "Review your answers\n\nReady to submit your answers?\n\n❯ 1. Submit answers\n  2. Cancel";
    expect(tmux_lib.tmux_answerDialog("%5", screen)).toBe(true);
    expect(keys).toEqual(["%5:Enter"]);
}

function assert_tmux_answerDialog_sends_nothing_for_a_checkbox_in_a_normal_reply(): void {
    const keys: string[] = collectSentKeys();
    expect(tmux_lib.tmux_answerDialog("%5", "- [ ] item\n❯ ")).toBe(false);
    expect(keys).toEqual([]);
}

function assert_tmux_answerDialog_sends_nothing_for_a_normal_screen(): void {
    const keys: string[] = collectSentKeys();
    expect(tmux_lib.tmux_answerDialog("%3", "❯ hello")).toBe(false);
    expect(keys).toEqual([]);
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
        stubCapturePaneWithScreen(screen);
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

function registerAnswerDialogTests(): void {
    installTestHooks();
    test("test_tmux_answerDialog_sends_Down_when_trust_prompt_has_No_selected", assert_tmux_answerDialog_sends_Down_when_trust_prompt_has_No_selected);
    test("test_tmux_answerDialog_sends_Enter_for_trust_prompt_with_Yes_selected", assert_tmux_answerDialog_sends_Enter_for_trust_prompt_with_Yes_selected);
    test("test_tmux_answerDialog_sends_Enter_for_any_Esc_to_cancel_dialog", assert_tmux_answerDialog_sends_Enter_for_any_Esc_to_cancel_dialog);
    test("test_tmux_answerDialog_toggles_one_option_then_moves_on_in_a_multi_select_dialog", assert_tmux_answerDialog_toggles_one_option_then_moves_on_in_a_multi_select_dialog);
    test("test_tmux_answerDialog_only_moves_on_when_a_multi_select_option_is_already_checked", assert_tmux_answerDialog_only_moves_on_when_a_multi_select_option_is_already_checked);
    test("test_tmux_answerDialog_presses_Enter_on_the_review_screen_that_has_no_Esc_footer", assert_tmux_answerDialog_presses_Enter_on_the_review_screen_that_has_no_Esc_footer);
    test("test_tmux_answerDialog_sends_nothing_for_a_checkbox_in_a_normal_reply", assert_tmux_answerDialog_sends_nothing_for_a_checkbox_in_a_normal_reply);
    test("test_tmux_answerDialog_sends_nothing_for_a_normal_screen", assert_tmux_answerDialog_sends_nothing_for_a_normal_screen);
}

function registerWaitForClaudeReadinessTests(): void {
    installTestHooks();
    test("test_tmux_waitForClaudeReadiness_answers_dialog_instead_of_treating_glyph_as_ready", assert_tmux_waitForClaudeReadiness_answers_dialog_instead_of_treating_glyph_as_ready);
    test("test_tmux_waitForClaudeReadiness_throws_on_login_screens", assert_tmux_waitForClaudeReadiness_throws_on_login_screens);
    test("test_tmux_waitForClaudeReadiness_uses_given_poll_count_interval_and_dialog_wait", assert_tmux_waitForClaudeReadiness_uses_given_poll_count_interval_and_dialog_wait);
}

describe("tmux_answerDialog", registerAnswerDialogTests);
describe("tmux_waitForClaudeReadiness", registerWaitForClaudeReadinessTests);
