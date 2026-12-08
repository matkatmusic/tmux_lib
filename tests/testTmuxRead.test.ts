import { Readable } from "node:stream";
import { tmux_lib } from "../tmuxLib.ts";
import type { RunResult } from "../tmuxLibInternal.ts";
import { addTeardown, buildPyLambda } from "./testTmuxLibHelpersC.ts";

// === Bucket: Read ===
// The Python file defines only helpers and fixtures: it has no test functions.

// Helper: replace process.stdin with an in-memory stream carrying the payload; teardown restores it.
function replaceStdinWithPayload(payload: string): void {
    const original: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(process, "stdin");
    Object.defineProperty(process, "stdin", { value: Readable.from([payload]), configurable: true });
    function resetStdinToOriginal(): void {
        Object.defineProperty(process, "stdin", original!);
    }
    addTeardown(resetStdinToOriginal);
}

export { replaceStdinWithPayload as _stdin };

export class _FakeProc {
    public stdout: string;
    public stderr: string;
    public returncode: number;

    public constructor(stdout: string = "", stderr: string = "", returncode: number = 0) {
        this.stdout = stdout;
        this.stderr = stderr;
        this.returncode = returncode;
    }
}

function createFakeRun(
    rc: number,
    stdout: string = "",
    stderr: string = "",
    calls: string[][] | undefined = undefined,
): (argv: string[]) => RunResult & { args: string[] } {
    function pushCallAndBuildResult(argv: string[]): RunResult & { args: string[] } {
        if (calls !== undefined) {
            calls.push(argv);
        }
        return { args: argv, returncode: rc, stdout, stderr };
    }
    return buildPyLambda(1, Infinity, pushCallAndBuildResult);
}

export { createFakeRun as _make_fake_run };

// Fixture session_name: setup clears any stale session; teardown kills it again.
function createSessionNameFixture(): string {
    const name: string = `tmux-py-session-test-${process.pid}`;
    tmux_lib.tmux_killSession(name);
    function stopSessionAtTeardown(): void {
        tmux_lib.tmux_killSession(name);
    }
    addTeardown(stopSessionAtTeardown);
    return name;
}

export { createSessionNameFixture as session_name };

// Fixture tmux_session_panes: setup kills any stale session first.
function createSessionPanesFixture(): string {
    const name: string = `tmux-py-pane-test-${process.pid}`;
    tmux_lib.tmux_killSession(name);
    const rc: number = tmux_lib.tmux_newSession(name);
    if (rc !== 0) {
        throw new Error("fixture precondition: new session must succeed");
    }
    function stopSessionAtTeardown(): void {
        tmux_lib.tmux_killSession(name);
    }
    addTeardown(stopSessionAtTeardown);
    return name;
}

export { createSessionPanesFixture as tmux_session_panes };

// Helper: returns the first pane id (e.g. "%0") in the session.
function getFirstPaneId(session: string): string {
    const rows: string[] = tmux_lib.tmux_listPanes(session, "-F", "#{pane_id}");
    return rows.length > 0 ? rows[0]! : "";
}

export { getFirstPaneId as _first_pane_id };
