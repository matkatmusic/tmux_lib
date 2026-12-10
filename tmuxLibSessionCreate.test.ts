import { describe, expect, test } from "bun:test";
import { tmux_lib } from "./tmuxLib.ts";
import { tmux_createMissingSession, tmux_createAttachedSession } from "./tmuxLibSessionCreate.ts";
import { setStubRun } from "./tests/testTmuxLibHelpersA.ts";
import { installTestHooks } from "./tests/testTmuxLibHelpersC.ts";

function assert_tmux_newAttachedSession_runs_new_session_without_detach(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    expect(tmux_createAttachedSession("s", "cmd")).toBe(0);
    expect(calls).toEqual([["tmux", "new-session", "-s", "s", "cmd"]]);
}

function assert_tmux_ensureSession_creates_a_detached_session_when_absent(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    expect(tmux_createMissingSession("s", "w", "/tmp", "cmd", "title")).toBe(0);
    expect(calls[1]).toEqual(["tmux", "new-session", "-d", "-s", "s", "-n", "w", "-c", "/tmp", "cmd"]);
}

function assert_tmux_lib_exposes_every_tmuxLibSessionCreate_member(): void {
    expect(tmux_lib.tmux_createAttachedSession).toBe(tmux_createAttachedSession);
    expect(tmux_lib.tmux_createMissingSession).toBe(tmux_createMissingSession);
}

function registerSessionCreateTests(): void {
    installTestHooks();
    test("tmux_newAttachedSession_runs_new_session_without_detach", assert_tmux_newAttachedSession_runs_new_session_without_detach);
    test("tmux_ensureSession_creates_a_detached_session_when_absent", assert_tmux_ensureSession_creates_a_detached_session_when_absent);
    test("tmux_lib_exposes_every_tmuxLibSessionCreate_member", assert_tmux_lib_exposes_every_tmuxLibSessionCreate_member);
}

describe("tmuxLibSessionCreate", registerSessionCreateTests);
