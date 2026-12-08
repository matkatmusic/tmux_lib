import { expect } from "bun:test";
import { existsTmuxSession, existsTmuxWindow, getTmuxOption, matchTmuxPaneTitle, stopTmuxSession } from "./testTmuxCreateQueries.ts";
import { generateUniqueSuffix, test } from "./testTmuxLibHelpersA.ts";

function assert_queries_report_a_miss_for_a_missing_session(): void {
    const name: string = `tmux-create-queries-missing-${generateUniqueSuffix()}`;
    stopTmuxSession(name);
    expect(existsTmuxSession(name)).toBe(false);
    expect(existsTmuxWindow(name, "window")).toBe(false);
    expect(matchTmuxPaneTitle(name, "title")).toBe(false);
    expect(getTmuxOption(name, "status")).toBe("");
}

test("queries_report_a_miss_for_a_missing_session", assert_queries_report_a_miss_for_a_missing_session);
