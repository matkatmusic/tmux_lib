import { describe, expect, spyOn } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { getLiveTimeoutMs, test } from "./testTmuxLibHelpersA.ts";
import { createSessionNameFixture, isTmuxSessionPresent, isTmuxPaneTitled, createSessionCleanFixture, createSessionPanesFixture, getTmuxOption, isTmuxWindowPresent } from "./testTmuxLibHelpersB.ts";
import { getCaptureStreams, installTestHooks } from "./testTmuxLibHelpersC.ts";

function getZero(): number {
    return 0;
}

function getOne(): number {
    return 1;
}

function executeNothing(): void {}

function installEnsureSessionSpies(hasSessionImpl: () => number, windowExistsImpl: () => number) {
    return {
        has_session: spyOn(tmux_lib, "tmux_hasSession").mockImplementation(hasSessionImpl),
        window_exists: spyOn(tmux_lib, "tmux_windowExists").mockImplementation(windowExistsImpl),
        new_session: spyOn(tmux_lib, "tmux_newSession").mockImplementation(getZero),
        new_window: spyOn(tmux_lib, "tmux_newWindow").mockImplementation(getZero),
        set_option: spyOn(tmux_lib, "tmux_setOptionForTarget").mockImplementation(getZero),
        set_title: spyOn(tmux_lib, "tmux_setPaneTitle").mockImplementation(getZero),
        ensure_keepalive: spyOn(tmux_lib, "tmux_ensureKeepalivePane").mockImplementation(executeNothing),
    };
}

function assert_newSessionOptionsWereSet(spies: ReturnType<typeof installEnsureSessionSpies>): void {
    expect(spies.set_option.mock.calls).toEqual([
        ["sess", "remain-on-exit", "off"],
        ["sess", "mouse", "on"],
        ["sess", "pane-border-status", "top"],
        ["sess", "pane-border-format", " #{pane_title} "],
    ]);
}

function assert_tmux_ensureSession_creates_session_when_absent(): void {
    const spies = installEnsureSessionSpies(getOne, getZero);
    const rc: number = tmux_lib.tmux_ensureSession("sess", "win", "/tmp", "sleep 9999", "KA");
    expect(rc).toBe(0);
    expect(spies.has_session.mock.calls).toEqual([["sess"]]);
    expect(spies.new_session.mock.calls).toEqual([["sess", "-n", "win", "-c", "/tmp", "sleep 9999"]]);
    expect(spies.window_exists).not.toHaveBeenCalled();
    expect(spies.new_window).not.toHaveBeenCalled();
    expect(spies.ensure_keepalive).not.toHaveBeenCalled();
    assert_newSessionOptionsWereSet(spies);
    expect(spies.set_title.mock.calls).toEqual([["sess:win.0", "KA"]]);
}

function assert_tmux_ensureSession_creates_window_when_session_exists_but_window_absent(): void {
    const spies = installEnsureSessionSpies(getZero, getOne);
    const rc: number = tmux_lib.tmux_ensureSession("sess", "win", "/work", "sleep 1", "KA2");
    expect(rc).toBe(0);
    expect(spies.new_session).not.toHaveBeenCalled();
    expect(spies.set_option).not.toHaveBeenCalled();
    expect(spies.ensure_keepalive).not.toHaveBeenCalled();
    expect(spies.new_window.mock.calls).toEqual([["sess", "win", "-c", "/work", "sleep 1"]]);
    expect(spies.set_title.mock.calls).toEqual([["sess:win.0", "KA2"]]);
}

function assert_tmux_ensureSession_delegates_to_keepalive_pane_when_both_exist(): void {
    const spies = installEnsureSessionSpies(getZero, getZero);
    const rc: number = tmux_lib.tmux_ensureSession("sess", "win", "/d", "sleep 2", "KA3");
    expect(rc).toBe(0);
    expect(spies.new_session).not.toHaveBeenCalled();
    expect(spies.new_window).not.toHaveBeenCalled();
    expect(spies.set_option).not.toHaveBeenCalled();
    expect(spies.set_title).not.toHaveBeenCalled();
    expect(spies.ensure_keepalive.mock.calls).toEqual([["sess:win", "/d", "sleep 2", "KA3"]]);
}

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
    tmux_lib.tmux_ensureSession(tmux_session_clean, "main", "/tmp", "sleep 30", "keepalive");
    expect(isTmuxSessionPresent(tmux_session_clean)).toBe(true);
}

function assert_ensure_session_sets_keepalive_pane_title(): void {
    const tmux_session_clean: string = createSessionCleanFixture();
    tmux_lib.tmux_ensureSession(tmux_session_clean, "main", "/tmp", "sleep 30", "keepalive");
    expect(isTmuxPaneTitled(`${tmux_session_clean}:main`, "keepalive")).toBe(true);
}

function assert_ensure_session_applies_pane_border_status_top(): void {
    const tmux_session_clean: string = createSessionCleanFixture();
    tmux_lib.tmux_ensureSession(tmux_session_clean, "main", "/tmp", "sleep 30", "keepalive");
    const border: string = getTmuxOption(tmux_session_clean, "pane-border-status");
    expect(border).toBe("top");
}

function assert_split_worker_pane_returns_pane_id(): void {
    const tmux_session_clean: string = createSessionCleanFixture();
    tmux_lib.tmux_ensureSession(tmux_session_clean, "main", "/tmp", "sleep 30", "keepalive");
    const worker: string | undefined = tmux_lib.tmux_splitWorkerPane(`${tmux_session_clean}:main`, "/tmp", "sleep 30");
    expect(worker).toBeTruthy();
    expect(String(worker).startsWith("%")).toBe(true);
}

function assert_ensure_session_idempotent_on_existing_session(): void {
    const tmux_session_clean: string = createSessionCleanFixture();
    tmux_lib.tmux_ensureSession(tmux_session_clean, "main", "/tmp", "sleep 30", "keepalive");
    tmux_lib.tmux_ensureSession(tmux_session_clean, "main", "/tmp", "sleep 30", "keepalive");
    expect(isTmuxSessionPresent(tmux_session_clean)).toBe(true);
}

function assert_ensure_session_adds_new_window_to_existing_session(): void {
    const tmux_session_clean: string = createSessionCleanFixture();
    tmux_lib.tmux_ensureSession(tmux_session_clean, "main", "/tmp", "sleep 30", "keepalive");
    const second: string = `secondwin-${process.pid}`;
    tmux_lib.tmux_ensureSession(tmux_session_clean, second, "/tmp", "sleep 30", "keepalive-2");
    expect(isTmuxWindowPresent(tmux_session_clean, second)).toBe(true);
}

function registerEnsureSessionTests(): void {
    installTestHooks();
    test("test_tmux_ensureSession_creates_session_when_absent", assert_tmux_ensureSession_creates_session_when_absent);
    test("test_tmux_ensureSession_creates_window_when_session_exists_but_window_absent", assert_tmux_ensureSession_creates_window_when_session_exists_but_window_absent);
    test("test_tmux_ensureSession_delegates_to_keepalive_pane_when_both_exist", assert_tmux_ensureSession_delegates_to_keepalive_pane_when_both_exist);
}

function registerLiveTests(): void {
    installTestHooks();
    test("test_newSession_createsSession", assert_newSession_createsSession, getLiveTimeoutMs());
    test("test_newSession_rejectsDuplicate", assert_newSession_rejectsDuplicate, getLiveTimeoutMs());
    test("test_newPane_addsPaneToSession", assert_newPane_addsPaneToSession, getLiveTimeoutMs());
    test("test_newPane_failsOnNonexistentSession", assert_newPane_failsOnNonexistentSession, getLiveTimeoutMs());
    test("test_ensure_session_creates_new_session", assert_ensure_session_creates_new_session, getLiveTimeoutMs());
    test("test_ensure_session_sets_keepalive_pane_title", assert_ensure_session_sets_keepalive_pane_title, getLiveTimeoutMs());
    test("test_ensure_session_applies_pane_border_status_top", assert_ensure_session_applies_pane_border_status_top, getLiveTimeoutMs());
    test("test_split_worker_pane_returns_pane_id", assert_split_worker_pane_returns_pane_id, getLiveTimeoutMs());
    test("test_ensure_session_idempotent_on_existing_session", assert_ensure_session_idempotent_on_existing_session, getLiveTimeoutMs());
    test("test_ensure_session_adds_new_window_to_existing_session", assert_ensure_session_adds_new_window_to_existing_session, getLiveTimeoutMs());
}

describe("tmux_ensureSession", registerEnsureSessionTests);
describe("live", registerLiveTests);
