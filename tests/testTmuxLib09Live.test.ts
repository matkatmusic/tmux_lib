import { describe, expect } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { getLiveTimeoutMs, registerTmuxTest } from "./testTmuxLibHelpersA.ts";
import { createSessionNameFixture, createSessionPanesFixture } from "./testTmuxLibHelpersB.ts";
import { getCaptureStreams, installTestHooks } from "./testTmuxLibHelpersC.ts";

function assert_killSession_fails_onNonexistentSession(): void {
    const session_name: string = createSessionNameFixture();
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    const rc: number = tmux_lib.tmux_killSession(session_name);
    expect(rc).not.toBe(0);
    streams.err();
}

function assert_killSession_succeeds_onExistingSession(): void {
    const session_name: string = createSessionNameFixture();
    expect(tmux_lib.tmux_newSession(session_name)).toBe(0);
    const rc: number = tmux_lib.tmux_killSession(session_name);
    expect(rc).toBe(0);
}

function assert_killPane_removesLivePane(): void {
    const tmux_session_panes: string = createSessionPanesFixture();
    expect(tmux_lib.tmux_newPane(tmux_session_panes)).toBe(0);
    const ids: string[] = tmux_lib.tmux_listPanes(tmux_session_panes, "-F", "#{pane_id}");
    expect(ids.length, "precondition: need at least 2 panes").toBeGreaterThanOrEqual(2);
    const second_id: string = ids[1]!;
    const rc: number = tmux_lib.tmux_killPane(second_id);
    expect(rc).toBe(0);
}

function assert_killPane_failsOnNonexistentTarget(): void {
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    const bogus: string = `nonexistent-${process.pid}`;
    const rc: number = tmux_lib.tmux_killPane(bogus);
    expect(rc).not.toBe(0);
    streams.err();
}

function registerLiveTests(): void {
    installTestHooks();
    registerTmuxTest("test_killSession_fails_onNonexistentSession", assert_killSession_fails_onNonexistentSession, getLiveTimeoutMs());
    registerTmuxTest("test_killSession_succeeds_onExistingSession", assert_killSession_succeeds_onExistingSession, getLiveTimeoutMs());
    registerTmuxTest("test_killPane_removesLivePane", assert_killPane_removesLivePane, getLiveTimeoutMs());
    registerTmuxTest("test_killPane_failsOnNonexistentTarget", assert_killPane_failsOnNonexistentTarget, getLiveTimeoutMs());
}

describe("live", registerLiveTests);
