import { describe, expect, test } from "bun:test";
import { tmux_lib } from "./tmuxLib.ts";
import { tmux_ensureSession, tmux_newAttachedSession } from "./tmuxLibSessionCreate.ts";
import { setStubRun } from "./tests/testTmuxLibHelpersA.ts";
import { installTestHooks } from "./tests/testTmuxLibHelpersC.ts";

function assert_tmux_newAttachedSession_runs_new_session_without_detach(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    expect(tmux_newAttachedSession("s", "cmd")).toBe(0);
    expect(calls).toEqual([["tmux", "new-session", "-s", "s", "cmd"]]);
}

function assert_tmux_ensureSession_creates_a_detached_session_when_absent(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    expect(tmux_ensureSession("s", "w", "/tmp", "cmd", "title")).toBe(0);
    expect(calls[1]).toEqual(["tmux", "new-session", "-d", "-s", "s", "-n", "w", "-c", "/tmp", "cmd"]);
}

function assert_tmux_lib_exposes_every_tmuxLibSessionCreate_member(): void {
    expect(tmux_lib.tmux_newAttachedSession).toBe(tmux_newAttachedSession);
    expect(tmux_lib.tmux_ensureSession).toBe(tmux_ensureSession);
}

function registerSessionCreateTests(): void {
    installTestHooks();
    test("tmux_newAttachedSession_runs_new_session_without_detach", assert_tmux_newAttachedSession_runs_new_session_without_detach);
    test("tmux_ensureSession_creates_a_detached_session_when_absent", assert_tmux_ensureSession_creates_a_detached_session_when_absent);
    test("tmux_lib_exposes_every_tmuxLibSessionCreate_member", assert_tmux_lib_exposes_every_tmuxLibSessionCreate_member);
}

describe("tmuxLibSessionCreate", registerSessionCreateTests);
