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
    const rc: number = tmux_lib.tmux_createMissingSession("sess", "win", "/tmp", "sleep 9999", "KA");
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
    const rc: number = tmux_lib.tmux_createMissingSession("sess", "win", "/work", "sleep 1", "KA2");
    expect(rc).toBe(0);
    expect(spies.new_session).not.toHaveBeenCalled();
    expect(spies.set_option).not.toHaveBeenCalled();
    expect(spies.ensure_keepalive).not.toHaveBeenCalled();
    expect(spies.new_window.mock.calls).toEqual([["sess", "win", "-c", "/work", "sleep 1"]]);
    expect(spies.set_title.mock.calls).toEqual([["sess:win.0", "KA2"]]);
}

function assert_tmux_ensureSession_delegates_to_keepalive_pane_when_both_exist(): void {
    const spies = installEnsureSessionSpies(getZero, getZero);
    const rc: number = tmux_lib.tmux_createMissingSession("sess", "win", "/d", "sleep 2", "KA3");
    expect(rc).toBe(0);
    expect(spies.new_session).not.toHaveBeenCalled();
    expect(spies.new_window).not.toHaveBeenCalled();
    expect(spies.set_option).not.toHaveBeenCalled();
    expect(spies.set_title).not.toHaveBeenCalled();
    expect(spies.ensure_keepalive.mock.calls).toEqual([["sess:win", "/d", "sleep 2", "KA3"]]);
}

function registerEnsureSessionTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_ensureSession_creates_session_when_absent", assert_tmux_ensureSession_creates_session_when_absent);
    registerTmuxTest("test_tmux_ensureSession_creates_window_when_session_exists_but_window_absent", assert_tmux_ensureSession_creates_window_when_session_exists_but_window_absent);
    registerTmuxTest("test_tmux_ensureSession_delegates_to_keepalive_pane_when_both_exist", assert_tmux_ensureSession_delegates_to_keepalive_pane_when_both_exist);
}

describe("tmux_ensureSession", registerEnsureSessionTests);
