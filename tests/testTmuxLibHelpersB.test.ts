import { expect } from "bun:test";
import { test } from "./testTmuxLibHelpersA.ts";
import { isTmuxSessionPresent, isTmuxWindowPresent } from "./testTmuxLibHelpersB.ts";

function assertSessionPresentIsFalseForMissingSession(): void {
    expect(isTmuxSessionPresent("no-such-session-for-helper-test")).toBe(false);
}

function assertWindowPresentIsFalseForMissingSession(): void {
    expect(isTmuxWindowPresent("no-such-session-for-helper-test", "w")).toBe(false);
}

test("isTmuxSessionPresent_is_false_for_a_session_that_does_not_exist", assertSessionPresentIsFalseForMissingSession);

test("isTmuxWindowPresent_is_false_for_a_session_that_does_not_exist", assertWindowPresentIsFalseForMissingSession);
