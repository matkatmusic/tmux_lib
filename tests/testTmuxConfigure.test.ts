import { tmux_lib } from "../tmuxLib.ts";
import type { RunResult } from "../tmuxLibInternal.ts";
import { executeRealTmux } from "./testTmuxLibHelpersA.ts";
import { addTeardown, buildPyLambda } from "./testTmuxLibHelpersC.ts";

// === Bucket: Configure ===
// The Python file defines only helpers and fixtures: it has no test functions.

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

// Fixture tmux_session_opts: unique isolated session, killed again at teardown.
function openOptionsSession(): string {
    const name: string = `tmux-py-opt-test-${process.pid}`;
    executeRealTmux("kill-session", "-t", name);
    const rc: number = tmux_lib.tmux_newSession(name);
    if (rc !== 0) {
        throw new Error("fixture failed to create tmux session");
    }
    function stopOptionsSession(): void {
        executeRealTmux("kill-session", "-t", name);
    }
    addTeardown(stopOptionsSession);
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
    function stopPanesSession(): void {
        tmux_lib.tmux_killSession(name);
    }
    addTeardown(stopPanesSession);
    return name;
}


// Helper: returns the first pane id (e.g. "%0") in the session.
function getFirstPaneId(session: string): string {
    const rows: string[] = tmux_lib.tmux_listPanes(session, "-F", "#{pane_id}");
    return rows.length > 0 ? rows[0]! : "";
}

// Fixture layout_session: real detached session with 3 panes for layout exercises.
function openLayoutSession(): string {
    const name: string = `tmux-py-lay-test-${process.pid}`;
    tmux_lib.tmux_newSession(name);
    tmux_lib.tmux_newPane(name);
    tmux_lib.tmux_newPane(name);
    function stopLayoutSession(): void {
        tmux_lib.tmux_killSession(name);
    }
    addTeardown(stopLayoutSession);
    return name;
}

export {
    createFakeRun as _make_fake_run,
    openOptionsSession as tmux_session_opts,
    openPanesSession as tmux_session_panes,
    getFirstPaneId as _first_pane_id,
    openLayoutSession as layout_session,
};

