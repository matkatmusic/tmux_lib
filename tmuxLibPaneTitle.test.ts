import { describe, expect, test } from "bun:test";
import { tmux_lib } from "./tmuxLib.ts";
import { setStubRun } from "./tests/testTmuxLibHelpersA.ts";
import { installTestHooks } from "./tests/testTmuxLibHelpersC.ts";

function assert_tmux_paneHasTitle_matches_the_exact_title(): void {
    setStubRun(0, "one\ntwo\n");
    expect(tmux_lib.tmux_paneHasTitle("w", "two")).toBe(0);
    expect(tmux_lib.tmux_paneHasTitle("w", "tw")).toBe(1);
}

function registerPaneTitleTests(): void {
    installTestHooks();
    test("tmux_paneHasTitle_matches_the_exact_title", assert_tmux_paneHasTitle_matches_the_exact_title);
}

describe("tmuxLibPaneTitle", registerPaneTitleTests);
