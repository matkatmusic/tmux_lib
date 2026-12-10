import { expect, test } from "bun:test";
import { buildIter, buildFakeRun, generateUniqueSuffix, getLiveTimeoutMs, getReadyGlyph, isTmuxInstalled } from "./testTmuxLibHelpersA.ts";

function assert_buildIter_returns_items_in_order_then_throws_StopIteration(): void {
    const next: () => number = buildIter([1, 2]);
    expect([next(), next()]).toEqual([1, 2]);
    expect(next).toThrow("StopIteration");
}

function assert_buildFakeRun_records_argv_and_returns_the_canned_result(): void {
    const calls: string[][] = [];
    const fake: ReturnType<typeof buildFakeRun> = buildFakeRun(4, "out", "err", calls);
    expect(fake(["a"], { capture_output: true, text: true })).toEqual({ returncode: 4, stdout: "out", stderr: "err" });
    expect(calls).toEqual([["a"]]);
}

function assert_generateUniqueSuffix_starts_with_the_process_id(): void {
    expect(generateUniqueSuffix().startsWith(`${process.pid}-`)).toBe(true);
}

function assert_isTmuxInstalled_matches_whether_the_tmux_binary_is_found(): void {
    expect(isTmuxInstalled()).toBe(Bun.which("tmux") !== null);
}

function assert_getLiveTimeoutMs_returns_sixty_seconds(): void {
    expect(getLiveTimeoutMs()).toBe(60000);
}

function assert_getReadyGlyph_returns_the_claude_prompt_glyph(): void {
    expect(getReadyGlyph()).toBe("❯");
}

test("buildIter_returns_items_in_order_then_throws_StopIteration", assert_buildIter_returns_items_in_order_then_throws_StopIteration);
test("buildFakeRun_records_argv_and_returns_the_canned_result", assert_buildFakeRun_records_argv_and_returns_the_canned_result);
test("generateUniqueSuffix_starts_with_the_process_id", assert_generateUniqueSuffix_starts_with_the_process_id);
test("isTmuxInstalled_matches_whether_the_tmux_binary_is_found", assert_isTmuxInstalled_matches_whether_the_tmux_binary_is_found);
test("getLiveTimeoutMs_returns_sixty_seconds", assert_getLiveTimeoutMs_returns_sixty_seconds);
test("getReadyGlyph_returns_the_claude_prompt_glyph", assert_getReadyGlyph_returns_the_claude_prompt_glyph);
