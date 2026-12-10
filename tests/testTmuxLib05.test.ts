import { describe, expect } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { tmux_lib_internal, type RunResult } from "../tmuxLibInternal.ts";
import { getLiveTimeoutMs, executeRealTmux, registerTmuxTest } from "./testTmuxLibHelpersA.ts";
import { createSessionOptsFixture } from "./testTmuxLibHelpersB.ts";
import { getCaptureStreams, stopRealSession, installTestHooks } from "./testTmuxLibHelpersC.ts";

function assert_setOptionForWindow_rejects_nonexistent_window(): void {
    const session: string = createSessionOptsFixture();
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    const bogus_win: string = `nosuch-${process.pid}`;
    const rc: number = tmux_lib.tmux_setOptionForWindow(`${session}:${bogus_win}`, "aggressive-resize", "on");
    expect(rc).not.toBe(0);
    streams.out();
    streams.err();
}

function assert_setOptionForWindow_accepts_valid_window_option(): void {
    const session: string = createSessionOptsFixture();
    const win: string = `optwin-${process.pid}`;
    const rc_new: number = tmux_lib.tmux_newWindow(session, win);
    expect(rc_new, "precondition: tmux_newWindow should succeed").toBe(0);
    const rc: number = tmux_lib.tmux_setOptionForWindow(`${session}:${win}`, "aggressive-resize", "on");
    expect(rc).toBe(0);
}

function assert_setOptionGlobally_rejects_invalid_option(): void {
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    const rc: number = tmux_lib.tmux_setOptionGlobally("not-a-real-option", "foo");
    expect(rc).not.toBe(0);
    streams.out();
    streams.err();
}

function assert_setOptionGlobally_accepts_valid_global_option(): void {
    const proc: RunResult = executeRealTmux("show-options", "-gv", "mouse");
    const strippedStdout: string = tmux_lib_internal.strip(proc.stdout);
    const isStdoutEmpty: boolean = strippedStdout === "";
    let current: string = strippedStdout;
    if (isStdoutEmpty) {
        current = "off";
    }
    const rc: number = tmux_lib.tmux_setOptionGlobally("mouse", current);
    expect(rc).toBe(0);
}

function assert_setOptionForTarget_rejects_nonexistent_target(): void {
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    const bogus: string = `nonexistent-${process.pid}`;
    stopRealSession(bogus);
    const rc: number = tmux_lib.tmux_setOptionForTarget(bogus, "mouse", "on");
    expect(rc).not.toBe(0);
    streams.out();
    streams.err();
}

function assert_setOptionForTarget_rejects_invalid_option(): void {
    const session: string = createSessionOptsFixture();
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    const rc: number = tmux_lib.tmux_setOptionForTarget(session, "not-a-real-option", "foo");
    expect(rc).not.toBe(0);
    streams.out();
    streams.err();
}

function assert_setOptionForTarget_accepts_valid_session_option(): void {
    const session: string = createSessionOptsFixture();
    const rc: number = tmux_lib.tmux_setOptionForTarget(session, "remain-on-exit", "off");
    expect(rc).toBe(0);
}

function registerLiveSetOptionTests(): void {
    installTestHooks();
    registerTmuxTest("test_setOptionForWindow_rejects_nonexistent_window", assert_setOptionForWindow_rejects_nonexistent_window, getLiveTimeoutMs());
    registerTmuxTest("test_setOptionForWindow_accepts_valid_window_option", assert_setOptionForWindow_accepts_valid_window_option, getLiveTimeoutMs());
    registerTmuxTest("test_setOptionGlobally_rejects_invalid_option", assert_setOptionGlobally_rejects_invalid_option, getLiveTimeoutMs());
    registerTmuxTest("test_setOptionGlobally_accepts_valid_global_option", assert_setOptionGlobally_accepts_valid_global_option, getLiveTimeoutMs());
    registerTmuxTest("test_setOptionForTarget_rejects_nonexistent_target", assert_setOptionForTarget_rejects_nonexistent_target, getLiveTimeoutMs());
    registerTmuxTest("test_setOptionForTarget_rejects_invalid_option", assert_setOptionForTarget_rejects_invalid_option, getLiveTimeoutMs());
    registerTmuxTest("test_setOptionForTarget_accepts_valid_session_option", assert_setOptionForTarget_accepts_valid_session_option, getLiveTimeoutMs());
}

describe("live set option", registerLiveSetOptionTests);
