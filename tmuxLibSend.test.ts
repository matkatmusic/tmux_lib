import { describe, expect, test } from "bun:test";
import { tmux_lib } from "./tmuxLib.ts";
import { getTmuxLibSend } from "./tmuxLibSend.ts";
import { setStubRun } from "./tests/testTmuxLibHelpersA.ts";
import { installTestHooks } from "./tests/testTmuxLibHelpersC.ts";

function assert_tmux_sendEnter_sends_the_Enter_token(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    expect(getTmuxLibSend().tmux_sendEnter("%1")).toBe(0);
    expect(calls).toEqual([["tmux", "send-keys", "-t", "%1", "Enter"]]);
}

function assert_tmux_sendCtrlC_sends_the_C_c_token(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    expect(tmux_lib.tmux_sendCtrlC("%1")).toBe(0);
    expect(calls).toEqual([["tmux", "send-keys", "-t", "%1", "C-c"]]);
}

function assert_tmux_inputBoxHoldsText_is_true_only_for_a_glyph_line_with_content(): void {
    setStubRun(0, "❯ hello\n");
    expect(tmux_lib.tmux_inputBoxHoldsText("%1")).toBe(true);
    setStubRun(0, "❯  \n");
    expect(tmux_lib.tmux_inputBoxHoldsText("%1")).toBe(false);
}

function assert_tmux_inputBoxHoldsText_ignores_submitted_glyph_lines_above_an_empty_prompt(): void {
    setStubRun(0, "❯ echo hi\nhi\n❯ \n");
    expect(tmux_lib.tmux_inputBoxHoldsText("%1")).toBe(false);
}

function registerSendTests(): void {
    installTestHooks();
    test("tmux_sendEnter_sends_the_Enter_token", assert_tmux_sendEnter_sends_the_Enter_token);
    test("tmux_sendCtrlC_sends_the_C_c_token", assert_tmux_sendCtrlC_sends_the_C_c_token);
    test("tmux_inputBoxHoldsText_is_true_only_for_a_glyph_line_with_content", assert_tmux_inputBoxHoldsText_is_true_only_for_a_glyph_line_with_content);
    test("tmux_inputBoxHoldsText_ignores_submitted_glyph_lines_above_an_empty_prompt", assert_tmux_inputBoxHoldsText_ignores_submitted_glyph_lines_above_an_empty_prompt);
}

describe("tmuxLibSend", registerSendTests);
