import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spyOn } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import type { RunResult } from "../tmuxLibInternal.ts";
import { existsTmuxSession, existsTmuxWindow, getTmuxOption, matchTmuxPaneTitle, stopTmuxSession } from "./testTmuxCreateQueries.ts";
import { addTeardown, buildPyLambda } from "./testTmuxLibHelpersC.ts";

// === Bucket: Create ===
// The Python file defines only helpers and fixtures: it has no test functions.

function createFakeRun(
    rc: number,
    stdout: string = "",
    stderr: string = "",
    calls: string[][] | undefined = undefined,
): (argv: string[]) => RunResult & { args: string[] } {
    function executeFakeRun(argv: string[]): RunResult & { args: string[] } {
        if (calls !== undefined) {
            calls.push(argv);
        }
        return { args: argv, returncode: rc, stdout, stderr };
    }
    return buildPyLambda(1, Infinity, executeFakeRun);
}

export class _FakeCompleted {
    public returncode: number;
    public stdout: string;
    public stderr: string;

    public constructor(returncode: number, stdout: string = "", stderr: string = "") {
        this.returncode = returncode;
        this.stdout = stdout;
        this.stderr = stderr;
    }
}

// Fixture session_name: setup clears any stale session; teardown kills it again.
function getSessionName(): string {
    const name: string = `tmux-py-session-test-${process.pid}`;
    tmux_lib.tmux_killSession(name);
    function stopSession(): void {
        tmux_lib.tmux_killSession(name);
    }
    addTeardown(stopSession);
    return name;
}


// Fixture tmux_session_panes: setup kills any stale session first.
function openPanesSession(): string {
    const name: string = `tmux-py-pane-test-${process.pid}`;
    tmux_lib.tmux_killSession(name);
    const rc: number = tmux_lib.tmux_newSession(name);
    if (rc !== 0) {
        throw new Error("fixture precondition: new session must succeed");
    }
    function stopSession(): void {
        tmux_lib.tmux_killSession(name);
    }
    addTeardown(stopSession);
    return name;
}


// Fixture tmux_session_clean: unique session name, killed before and after the test.
function getCleanSessionName(): string {
    const name: string = `tmux-sh-launcher-test-${process.pid}`;
    stopTmuxSession(name);
    function stopCleanSession(): void {
        stopTmuxSession(name);
    }
    addTeardown(stopCleanSession);
    return name;
}

function writeTmuxTargetSidecar(tmpdir_inv: string, pane_id: string): void {
    writeFileSync(join(tmpdir_inv, "tmux_target"), pane_id + "\n");
}

// Fixture kill_calls: captures pane-id + retile-target instead of touching tmux.
function createKillCalls(): { calls: [string, string][]; fake_bg: (pane_target: string, retile_target: string) => void } {
    const calls: [string, string][] = [];
    function collectKillCall(pane_target: string, retile_target: string): void {
        calls.push([pane_target, retile_target]);
    }
    const fake_bg = buildPyLambda(2, 2, collectKillCall);
    return { calls, fake_bg };
}

// Fixture fake_tmux: fakes tmux_lib._tmux_live_pane_ids with a configurable set; undone at teardown.
function installFakeTmux(): { live: Set<string> } {
    const state: { live: Set<string> } = { live: new Set<string>() };
    function getLivePaneIds(): Set<string> {
        return new Set<string>(state.live);
    }
    const spy = spyOn(tmux_lib, "_tmux_live_pane_ids").mockImplementation(buildPyLambda(0, 0, getLivePaneIds));
    function resetSpy(): void {
        spy.mockRestore();
    }
    addTeardown(resetSpy);
    return state;
}

// Writes a minimal per-invocation tmpdir with a tmux_target sidecar.
function createTmpdir(tmp_path: string, tmux_target: string = "%42"): string {
    const d: string = join(tmp_path, "todo.XXXX");
    mkdirSync(d);
    writeFileSync(join(d, "tmux_target"), `${tmux_target}\n`);
    return d;
}

export {
    createFakeRun as _make_fake_run,
    getSessionName as session_name,
    openPanesSession as tmux_session_panes,
    existsTmuxSession as _tmux_has_session,
    existsTmuxWindow as _tmux_window_exists,
    matchTmuxPaneTitle as _tmux_pane_has_title,
    getTmuxOption as _tmux_show_option,
    stopTmuxSession as _kill,
    getCleanSessionName as tmux_session_clean,
    writeTmuxTargetSidecar as _writeSidecar,
    createKillCalls as kill_calls,
    installFakeTmux as fake_tmux,
    createTmpdir as _make_tmpdir,
};
