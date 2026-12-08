import { expect } from "bun:test";
import { test } from "./testTmuxLibHelpersA.ts";
import { isTmuxSessionPresent, isTmuxWindowPresent } from "./testTmuxLibHelpersB.ts";

test("isTmuxSessionPresent_is_false_for_a_session_that_does_not_exist", (): void => {
  expect(isTmuxSessionPresent("no-such-session-for-helper-test")).toBe(false);
});

test("isTmuxWindowPresent_is_false_for_a_session_that_does_not_exist", (): void => {
  expect(isTmuxWindowPresent("no-such-session-for-helper-test", "w")).toBe(false);
});
