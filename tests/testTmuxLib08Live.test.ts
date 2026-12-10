import { describe, expect } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { getLiveTimeoutMs, registerTmuxTest } from "./testTmuxLibHelpersA.ts";
import { createSessionNameFixture, isTmuxSessionPresent, isTmuxPaneTitled, createSessionCleanFixture, createSessionPanesFixture, getTmuxOption, isTmuxWindowPresent } from "./testTmuxLibHelpersB.ts";
import { getCaptureStreams, installTestHooks } from "./testTmuxLibHelpersC.ts";

function assert_newSession_createsSession(): void {
    const session_name: string = createSessionNameFixture();
    const rc: number = tmux_lib.tmux_newSession(session_name);
    expect(rc).toBe(0);
}

function assert_newSession_rejectsDuplicate(): void {
    const session_name: string = createSessionNameFixture();
    expect(tmux_lib.tmux_newSession(session_name)).toBe(0);
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    const rc: number = tmux_lib.tmux_newSession(session_name);
    expect(rc).not.toBe(0);
    streams.err();
}

function assert_newPane_addsPaneToSession(): void {
    const tmux_session_panes: string = createSessionPanesFixture();
    const rc: number = tmux_lib.tmux_newPane(tmux_session_panes);
    expect(rc).toBe(0);
}

function assert_newPane_failsOnNonexistentSession(): void {
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    const bogus: string = `nonexistent-${process.pid}`;
    const rc: number = tmux_lib.tmux_newPane(bogus);
    expect(rc).not.toBe(0);
    streams.err();
}

function assert_ensure_session_creates_new_session(): void {
    const tmux_session_clean: string = createSessionCleanFixture();
    tmux_lib.tmux_createMissingSession(tmux_session_clean, "main", "/tmp", "sleep 30", "keepalive");
    expect(isTmuxSessionPresent(tmux_session_clean)).toBe(true);
}

function assert_ensure_session_sets_keepalive_pane_title(): void {
    const tmux_session_clean: string = createSessionCleanFixture();
    tmux_lib.tmux_createMissingSession(tmux_session_clean, "main", "/tmp", "sleep 30", "keepalive");
    expect(isTmuxPaneTitled(`${tmux_session_clean}:main`, "keepalive")).toBe(true);
}

function assert_ensure_session_applies_pane_border_status_top(): void {
    const tmux_session_clean: string = createSessionCleanFixture();
    tmux_lib.tmux_createMissingSession(tmux_session_clean, "main", "/tmp", "sleep 30", "keepalive");
    const border: string = getTmuxOption(tmux_session_clean, "pane-border-status");
    expect(border).toBe("top");
}

function assert_split_worker_pane_returns_pane_id(): void {
    const tmux_session_clean: string = createSessionCleanFixture();
    tmux_lib.tmux_createMissingSession(tmux_session_clean, "main", "/tmp", "sleep 30", "keepalive");
    const worker: string | undefined = tmux_lib.tmux_splitWorkerPane(`${tmux_session_clean}:main`, "/tmp", "sleep 30");
    expect(worker).toBeTruthy();
    expect(String(worker).startsWith("%")).toBe(true);
}

function assert_ensure_session_idempotent_on_existing_session(): void {
    const tmux_session_clean: string = createSessionCleanFixture();
    tmux_lib.tmux_createMissingSession(tmux_session_clean, "main", "/tmp", "sleep 30", "keepalive");
    tmux_lib.tmux_createMissingSession(tmux_session_clean, "main", "/tmp", "sleep 30", "keepalive");
    expect(isTmuxSessionPresent(tmux_session_clean)).toBe(true);
}

function assert_ensure_session_adds_new_window_to_existing_session(): void {
    const tmux_session_clean: string = createSessionCleanFixture();
    tmux_lib.tmux_createMissingSession(tmux_session_clean, "main", "/tmp", "sleep 30", "keepalive");
    const second: string = `secondwin-${process.pid}`;
    tmux_lib.tmux_createMissingSession(tmux_session_clean, second, "/tmp", "sleep 30", "keepalive-2");
    expect(isTmuxWindowPresent(tmux_session_clean, second)).toBe(true);
}

function registerLiveTests(): void {
    installTestHooks();
    registerTmuxTest("test_newSession_createsSession", assert_newSession_createsSession, getLiveTimeoutMs());
    registerTmuxTest("test_newSession_rejectsDuplicate", assert_newSession_rejectsDuplicate, getLiveTimeoutMs());
    registerTmuxTest("test_newPane_addsPaneToSession", assert_newPane_addsPaneToSession, getLiveTimeoutMs());
    registerTmuxTest("test_newPane_failsOnNonexistentSession", assert_newPane_failsOnNonexistentSession, getLiveTimeoutMs());
    registerTmuxTest("test_ensure_session_creates_new_session", assert_ensure_session_creates_new_session, getLiveTimeoutMs());
    registerTmuxTest("test_ensure_session_sets_keepalive_pane_title", assert_ensure_session_sets_keepalive_pane_title, getLiveTimeoutMs());
    registerTmuxTest("test_ensure_session_applies_pane_border_status_top", assert_ensure_session_applies_pane_border_status_top, getLiveTimeoutMs());
    registerTmuxTest("test_split_worker_pane_returns_pane_id", assert_split_worker_pane_returns_pane_id, getLiveTimeoutMs());
    registerTmuxTest("test_ensure_session_idempotent_on_existing_session", assert_ensure_session_idempotent_on_existing_session, getLiveTimeoutMs());
    registerTmuxTest("test_ensure_session_adds_new_window_to_existing_session", assert_ensure_session_adds_new_window_to_existing_session, getLiveTimeoutMs());
}

describe("live", registerLiveTests);
