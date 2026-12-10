import { tmux_lib } from "../tmuxLib.ts";
import type { RunResult } from "../tmuxLibInternal.ts";
import { addTeardown, buildPyLambda } from "./testTmuxLibHelpersC.ts";

// === Bucket: Destroy ===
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

export { createFakeRun as _make_fake_run, getSessionName as session_name, openPanesSession as tmux_session_panes };

