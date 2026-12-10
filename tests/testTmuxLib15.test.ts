import { describe, expect } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { registerTmuxTest } from "./testTmuxLibHelpersA.ts";
import { collectSentKeys, getTrustYesScreen, installTestHooks } from "./testTmuxLibHelpersC.ts";

function getTrustNoScreen(): string {
    return "Do you trust the files in this folder?\n❯ No, exit\n  Yes\nEsc to cancel";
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

function registerAnswerDialogTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_answerDialog_sends_Down_when_trust_prompt_has_No_selected", assert_tmux_answerDialog_sends_Down_when_trust_prompt_has_No_selected);
    registerTmuxTest("test_tmux_answerDialog_sends_Enter_for_trust_prompt_with_Yes_selected", assert_tmux_answerDialog_sends_Enter_for_trust_prompt_with_Yes_selected);
    registerTmuxTest("test_tmux_answerDialog_sends_Enter_for_any_Esc_to_cancel_dialog", assert_tmux_answerDialog_sends_Enter_for_any_Esc_to_cancel_dialog);
    registerTmuxTest("test_tmux_answerDialog_toggles_one_option_then_moves_on_in_a_multi_select_dialog", assert_tmux_answerDialog_toggles_one_option_then_moves_on_in_a_multi_select_dialog);
    registerTmuxTest("test_tmux_answerDialog_only_moves_on_when_a_multi_select_option_is_already_checked", assert_tmux_answerDialog_only_moves_on_when_a_multi_select_option_is_already_checked);
    registerTmuxTest("test_tmux_answerDialog_presses_Enter_on_the_review_screen_that_has_no_Esc_footer", assert_tmux_answerDialog_presses_Enter_on_the_review_screen_that_has_no_Esc_footer);
    registerTmuxTest("test_tmux_answerDialog_sends_nothing_for_a_checkbox_in_a_normal_reply", assert_tmux_answerDialog_sends_nothing_for_a_checkbox_in_a_normal_reply);
    registerTmuxTest("test_tmux_answerDialog_sends_nothing_for_a_normal_screen", assert_tmux_answerDialog_sends_nothing_for_a_normal_screen);
}

describe("tmux_answerDialog", registerAnswerDialogTests);
