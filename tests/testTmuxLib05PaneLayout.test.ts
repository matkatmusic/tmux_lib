import { describe, expect } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { getLiveTimeoutMs, registerTmuxTest } from "./testTmuxLibHelpersA.ts";
import { getFirstPaneId, createLayoutSessionFixture, createSessionPanesFixture } from "./testTmuxLibHelpersB.ts";
import { getCaptureStreams, installTestHooks } from "./testTmuxLibHelpersC.ts";

function collectRowsContainingText(rows: string[], text: string): string[] {
    const matchingRows: string[] = [];
    for (const row of rows) {
        const hasText: boolean = row.includes(text);
        if (hasText) {
            matchingRows.push(row);
        }
    }
    return matchingRows;
}

function assert_selectPane_byKnownPaneId_succeeds(): void {
    const tmux_session_panes: string = createSessionPanesFixture();
    const pid: string = getFirstPaneId(tmux_session_panes);
    expect(pid, "precondition: a pane id must exist").toBeTruthy();
    const rc: number = tmux_lib.tmux_selectPane(pid);
    expect(rc).toBe(0);
}

function assert_setPaneTitle_succeeds(): void {
    const tmux_session_panes: string = createSessionPanesFixture();
    const pid: string = getFirstPaneId(tmux_session_panes);
    const rc: number = tmux_lib.tmux_setPaneTitle(pid, `titletest-${process.pid}`);
    expect(rc).toBe(0);
}

function assert_setPaneTitle_roundTripsThroughListPanes(): void {
    const tmux_session_panes: string = createSessionPanesFixture();
    const pid: string = getFirstPaneId(tmux_session_panes);
    const title: string = `titletest-${process.pid}`;
    expect(tmux_lib.tmux_setPaneTitle(pid, title)).toBe(0);
    const rows: string[] = tmux_lib.tmux_listPanes(tmux_session_panes);
    const rowsContainingTitle: string[] = collectRowsContainingText(rows, title);
    const isTitleListed: boolean = rowsContainingTitle.length > 0;
    expect(isTitleListed).toBe(true);
}

function assert_selectPane_failsOnNonexistentTarget(): void {
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    const bogus: string = `nonexistent-${process.pid}`;
    const rc: number = tmux_lib.tmux_selectPane(bogus);
    expect(rc).not.toBe(0);
    streams.err();
}

function assert_selectLayout_tiled_succeeds(): void {
    const layout_session: string = createLayoutSessionFixture();
    const rc: number = tmux_lib.tmux_selectLayout(layout_session, "tiled");
    expect(rc).toBe(0);
}

function assert_selectLayout_evenHorizontal_succeeds(): void {
    const layout_session: string = createLayoutSessionFixture();
    const rc: number = tmux_lib.tmux_selectLayout(layout_session, "even-horizontal");
    expect(rc).toBe(0);
}

function assert_selectLayout_invalidName_fails(): void {
    const layout_session: string = createLayoutSessionFixture();
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    const rc: number = tmux_lib.tmux_selectLayout(layout_session, "not-a-layout");
    expect(rc).not.toBe(0);
    streams.err();
}

function assert_retile_succeeds(): void {
    const layout_session: string = createLayoutSessionFixture();
    const rc: number = tmux_lib.tmux_retile(layout_session);
    expect(rc).toBe(0);
}

function assert_retile_nonexistentTarget_fails(): void {
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    const bogus: string = `nonexistent-${process.pid}-xyz`;
    const rc: number = tmux_lib.tmux_retile(bogus);
    expect(rc).not.toBe(0);
    streams.err();
}

function registerLivePaneAndLayoutTests(): void {
    installTestHooks();
    registerTmuxTest("test_selectPane_byKnownPaneId_succeeds", assert_selectPane_byKnownPaneId_succeeds, getLiveTimeoutMs());
    registerTmuxTest("test_setPaneTitle_succeeds", assert_setPaneTitle_succeeds, getLiveTimeoutMs());
    registerTmuxTest("test_setPaneTitle_roundTripsThroughListPanes", assert_setPaneTitle_roundTripsThroughListPanes, getLiveTimeoutMs());
    registerTmuxTest("test_selectPane_failsOnNonexistentTarget", assert_selectPane_failsOnNonexistentTarget, getLiveTimeoutMs());
    registerTmuxTest("test_selectLayout_tiled_succeeds", assert_selectLayout_tiled_succeeds, getLiveTimeoutMs());
    registerTmuxTest("test_selectLayout_evenHorizontal_succeeds", assert_selectLayout_evenHorizontal_succeeds, getLiveTimeoutMs());
    registerTmuxTest("test_selectLayout_invalidName_fails", assert_selectLayout_invalidName_fails, getLiveTimeoutMs());
    registerTmuxTest("test_retile_succeeds", assert_retile_succeeds, getLiveTimeoutMs());
    registerTmuxTest("test_retile_nonexistentTarget_fails", assert_retile_nonexistentTarget_fails, getLiveTimeoutMs());
}

describe("live pane and layout", registerLivePaneAndLayoutTests);
