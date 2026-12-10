import { describe, expect, test } from "bun:test";
import { tmux_lib } from "./tmuxLib.ts";
import { getTmuxLibWait } from "./tmuxLibWait.ts";
import { setStubRun } from "./tests/testTmuxLibHelpersA.ts";
import { installTestHooks } from "./tests/testTmuxLibHelpersC.ts";

function assert_tmux_answerDialog_presses_Enter_for_an_Esc_to_cancel_dialog(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    expect(getTmuxLibWait().tmux_answerDialog("%1", "Esc to cancel")).toBe(true);
    expect(calls).toEqual([["tmux", "send-keys", "-t", "%1", "Enter"]]);
}

function assert_tmux_answerDialog_is_false_and_silent_for_a_plain_screen(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    expect(tmux_lib.tmux_answerDialog("%1", "hello")).toBe(false);
    expect(calls).toEqual([]);
}

function registerWaitTests(): void {
    installTestHooks();
    test("tmux_answerDialog_presses_Enter_for_an_Esc_to_cancel_dialog", assert_tmux_answerDialog_presses_Enter_for_an_Esc_to_cancel_dialog);
    test("tmux_answerDialog_is_false_and_silent_for_a_plain_screen", assert_tmux_answerDialog_is_false_and_silent_for_a_plain_screen);
}

describe("tmuxLibWait", registerWaitTests);
