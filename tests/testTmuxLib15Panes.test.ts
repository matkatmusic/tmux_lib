import { expect, spyOn } from "bun:test";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { tmux_lib } from "../tmuxLib.ts";
import type { RunResult } from "../tmuxLibInternal.ts";
import { wrapFakeRun, setStubRun, registerTmuxTest } from "./testTmuxLibHelpersA.ts";
import { addTeardown, getCaptureStreams, buildPyLambda, installTestHooks } from "./testTmuxLibHelpersC.ts";

function assert_tmux_killOtherPanes_kills_every_pane_but_the_target(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    expect(tmux_lib.tmux_killOtherPanes("%3")).toBe(0);
    expect(calls).toEqual([["tmux", "kill-pane", "-a", "-t", "%3"]]);
}

function execute_named_cleanup_caller(): number {
    const rc: number = tmux_lib.tmux_killOtherPanes("%3");
    return rc;
}

function assert_tmux_killOtherPanes_logs_failure_with_caller_name(): void {
    setStubRun(1, "", "no pane");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    expect(execute_named_cleanup_caller()).toBe(1);
    expect(streams.err()).toStartWith("[execute_named_cleanup_caller] command 'tmux kill-pane -a -t %3' failed: no pane");
}

function assert_tmux_paneExists_is_true_when_tmux_finds_the_pane(): void {
    const calls: string[][] = [];
    setStubRun(0, "", "", calls);
    expect(tmux_lib.tmux_paneExists("%3")).toBe(true);
    expect(calls).toEqual([["tmux", "display-message", "-p", "-t", "%3", "#{pane_id}"]]);
}

function assert_tmux_paneExists_is_false_when_the_pane_is_gone(): void {
    setStubRun(1);
    expect(tmux_lib.tmux_paneExists("%3")).toBe(false);
}

function assert_tmux_newAttachedSession_runs_new_session_with_inherited_terminal(): void {
    const seen: Array<[string[], object]> = [];
    function appendRunCall(argv: string[], options: object): RunResult {
        seen.push([argv, options]);
        return { returncode: 0, stdout: "", stderr: "" };
    }
    spyOn(tmux_lib, "run").mockImplementation(wrapFakeRun(appendRunCall));
    expect(tmux_lib.tmux_createAttachedSession("s1", "-x", "200", "-y", "60", "python3 t.py")).toBe(0);
    expect(seen).toEqual([[["tmux", "new-session", "-s", "s1", "-x", "200", "-y", "60", "python3 t.py"], { check: false }]]);
}

function assert_tmux_newAttachedSession_returns_failure_code_and_logs(): void {
    setStubRun(1);
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    expect(tmux_lib.tmux_createAttachedSession("s1")).toBe(1);
    expect(streams.err()).toContain("command 'tmux new-session -s s1' failed");
}

function assert_tmux_capturePaneToFile_writes_the_pane_text_to_the_path(): void {
    const dir: string = mkdtempSync(join(tmpdir(), "capture-"));
    addTeardown(rmSync.bind(null, dir, { recursive: true }));
    const panes: string[] = [];
    function appendCapturedPane(pane: string, _l?: number): string {
        panes.push(pane);
        return "line one\n❯ two\n";
    }
    spyOn(tmux_lib, "tmux_capturePane").mockImplementation(buildPyLambda(1, 2, appendCapturedPane));
    tmux_lib.tmux_capturePaneToFile("%3", join(dir, "pane-%3.txt"));
    expect(readFileSync(join(dir, "pane-%3.txt"), "utf8")).toBe("line one\n❯ two\n");
    expect(panes).toEqual(["%3"]);
}

function main(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_killOtherPanes_kills_every_pane_but_the_target", assert_tmux_killOtherPanes_kills_every_pane_but_the_target);
    registerTmuxTest("test_tmux_killOtherPanes_logs_failure_with_caller_name", assert_tmux_killOtherPanes_logs_failure_with_caller_name);
    registerTmuxTest("test_tmux_paneExists_is_true_when_tmux_finds_the_pane", assert_tmux_paneExists_is_true_when_tmux_finds_the_pane);
    registerTmuxTest("test_tmux_paneExists_is_false_when_the_pane_is_gone", assert_tmux_paneExists_is_false_when_the_pane_is_gone);
    registerTmuxTest("test_tmux_newAttachedSession_runs_new_session_with_inherited_terminal", assert_tmux_newAttachedSession_runs_new_session_with_inherited_terminal);
    registerTmuxTest("test_tmux_newAttachedSession_returns_failure_code_and_logs", assert_tmux_newAttachedSession_returns_failure_code_and_logs);
    registerTmuxTest("test_tmux_capturePaneToFile_writes_the_pane_text_to_the_path", assert_tmux_capturePaneToFile_writes_the_pane_text_to_the_path);
}

if (import.meta.main) {
    main();
}
