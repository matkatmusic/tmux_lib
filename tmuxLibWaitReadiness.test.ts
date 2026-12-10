import { describe, expect, spyOn, test } from "bun:test";
import { buildPyLambda } from "./tests/testTmuxLibHelpersC.ts";
import { tmux_lib } from "./tmuxLib.ts";
import { setStubRun } from "./tests/testTmuxLibHelpersA.ts";
import { installTestHooks } from "./tests/testTmuxLibHelpersC.ts";

function waitWithoutSleeping(_s: number): void {}

function waitForClaudeReadinessOnPaneOne(): number {
    return tmux_lib.tmux_waitForClaudeReadiness("%1", 1);
}

function assert_tmux_waitForClaudeReadiness_timeout_is_in_seconds(): void {
    const captures: string[] = [];
    function collectPaneCapture(pane: string, _l?: number): string {
        captures.push(pane);
        return "loading";
    }
    spyOn(tmux_lib, "tmux_capturePane").mockImplementation(buildPyLambda(1, 2, collectPaneCapture));
    spyOn(tmux_lib, "sleep").mockImplementation(buildPyLambda(1, 1, waitWithoutSleeping));
    expect(tmux_lib.tmux_waitForClaudeReadiness("%1", 2, 0.5)).toBe(1);
    expect(captures.length).toBe(4);
}

function assert_tmux_waitForClaudeReadiness_throws_when_signed_out(): void {
    setStubRun(0, "Select login method");
    expect(waitForClaudeReadinessOnPaneOne).toThrow("signed out");
}

function assert_tmux_waitForClaudeReadiness_is_ready_on_a_start_screen_with_the_login_expires_warning(): void {
    // Scenario: a start screen with the login expires warning counts as ready, not signed out.
    const startScreen: string = [
        " ▐▛███▛█   Claude Code v2.1.332",
        "▝▜██████▀  Sonnet 5.5 with high effort · Claude Ultra",
        " ▝▝   ▝▝   ~/Programming/relationship-mermaid · /rc",
        "",
        "⚠ Your login expires in 3 days · run /login to renew",
        "  ⎿  SessionStart:startup says: claude-mem worker unreachable for 11 consecutive hooks.",
        "",
        "❯ Try \"how does mermaid-editor work?\"",
    ].join("\n");
    setStubRun(0, startScreen);
    // Step: the wait returns 0 (ready) and does not throw.
    expect(tmux_lib.tmux_waitForClaudeReadiness("%1", 1)).toBe(0);
}

function assert_tmux_waitForClaudeReadiness_throws_when_a_normal_line_says_run_login(): void {
    // Scenario: a normal line that says run /login still means signed out.
    setStubRun(0, "Please run /login\n❯ ");
    // Step: the wait throws.
    expect(waitForClaudeReadinessOnPaneOne).toThrow("signed out");
}

function registerWaitReadinessTests(): void {
    installTestHooks();
    test("tmux_waitForClaudeReadiness_timeout_is_in_seconds", assert_tmux_waitForClaudeReadiness_timeout_is_in_seconds);
    test("tmux_waitForClaudeReadiness_throws_when_signed_out", assert_tmux_waitForClaudeReadiness_throws_when_signed_out);
    test("tmux_waitForClaudeReadiness_is_ready_on_a_start_screen_with_the_login_expires_warning", assert_tmux_waitForClaudeReadiness_is_ready_on_a_start_screen_with_the_login_expires_warning);
    test("tmux_waitForClaudeReadiness_throws_when_a_normal_line_says_run_login", assert_tmux_waitForClaudeReadiness_throws_when_a_normal_line_says_run_login);
}

describe("tmuxLibWaitReadiness", registerWaitReadinessTests);
