import { describe, expect, spyOn } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { registerTmuxTest } from "./testTmuxLibHelpersA.ts";
import { installTestHooks } from "./testTmuxLibHelpersC.ts";

function getZero(): number {
    return 0;
}

function getOne(): number {
    return 1;
}

function getNoPaneId(): string | undefined {
    return undefined;
}

function getFortyTwoPaneId(): string | undefined {
    return "%42";
}

function assert_tmux_ensureKeepalivePane_returns_early_when_pane_with_title_exists(): void {
    const has_title = spyOn(tmux_lib, "tmux_paneHasTitle").mockImplementation(getZero);
    const split_worker = spyOn(tmux_lib, "tmux_splitWorkerPane").mockImplementation(getNoPaneId);
    const set_title = spyOn(tmux_lib, "tmux_setPaneTitle").mockImplementation(getZero);
    const retile = spyOn(tmux_lib, "tmux_retile").mockImplementation(getZero);
    const result: void = tmux_lib.tmux_ensureKeepalivePane("sess:win", "/tmp", "sleep 9999", "keepalive");
    expect(result).toBeUndefined();
    expect(has_title.mock.calls).toEqual([["sess:win", "keepalive"]]);
    expect(split_worker).not.toHaveBeenCalled();
    expect(set_title).not.toHaveBeenCalled();
    expect(retile).not.toHaveBeenCalled();
}

function assert_tmux_ensureKeepalivePane_creates_pane_sets_title_and_retiles_when_absent(): void {
    spyOn(tmux_lib, "tmux_paneHasTitle").mockImplementation(getOne);
    const split_worker = spyOn(tmux_lib, "tmux_splitWorkerPane").mockImplementation(getFortyTwoPaneId);
    const set_title = spyOn(tmux_lib, "tmux_setPaneTitle").mockImplementation(getZero);
    const retile = spyOn(tmux_lib, "tmux_retile").mockImplementation(getZero);
    tmux_lib.tmux_ensureKeepalivePane("sess:win", "/work", "sleep 9999", "keepalive");
    expect(split_worker.mock.calls).toEqual([["sess:win", "/work", "sleep 9999"]]);
    expect(set_title.mock.calls).toEqual([["%42", "keepalive"]]);
    expect(retile.mock.calls).toEqual([["sess:win"]]);
}

function assert_tmux_ensureKeepalivePane_skips_set_title_when_split_returns_none(): void {
    spyOn(tmux_lib, "tmux_paneHasTitle").mockImplementation(getOne);
    const split_worker = spyOn(tmux_lib, "tmux_splitWorkerPane").mockImplementation(getNoPaneId);
    const set_title = spyOn(tmux_lib, "tmux_setPaneTitle").mockImplementation(getZero);
    const retile = spyOn(tmux_lib, "tmux_retile").mockImplementation(getZero);
    tmux_lib.tmux_ensureKeepalivePane("sess:win", "/work", "sleep 9999", "keepalive");
    expect(split_worker.mock.calls).toEqual([["sess:win", "/work", "sleep 9999"]]);
    expect(set_title).not.toHaveBeenCalled();
    expect(retile.mock.calls).toEqual([["sess:win"]]);
}

function registerEnsureKeepalivePaneTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_ensureKeepalivePane_returns_early_when_pane_with_title_exists", assert_tmux_ensureKeepalivePane_returns_early_when_pane_with_title_exists);
    registerTmuxTest("test_tmux_ensureKeepalivePane_creates_pane_sets_title_and_retiles_when_absent", assert_tmux_ensureKeepalivePane_creates_pane_sets_title_and_retiles_when_absent);
    registerTmuxTest("test_tmux_ensureKeepalivePane_skips_set_title_when_split_returns_none", assert_tmux_ensureKeepalivePane_skips_set_title_when_split_returns_none);
}

describe("tmux_ensureKeepalivePane", registerEnsureKeepalivePaneTests);
