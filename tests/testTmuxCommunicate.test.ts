import { tmux_lib } from "../tmuxLib.ts";
import type { RunResult } from "../tmuxLibInternal.ts";
import { generateUniqueSuffix } from "./testTmuxLibHelpersA.ts";
import { addTeardown, buildPyLambda } from "./testTmuxLibHelpersC.ts";

// === Bucket: Communicate ===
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

// Bun cannot skip inside a running test: Python's pytest.skip is liveSessionTest in helpers_b, so this throws.
function openLiveTmuxSession(): string {
    const session: string = `tmux-sh-send-test-${generateUniqueSuffix()}`;
    const rc: number = tmux_lib.tmux_newSession(session);
    if (rc !== 0) {
        throw new Error("tmux_newSession failed; tmux likely unavailable");
    }
    function stopSession(): void {
        tmux_lib.tmux_killSession(session);
    }
    addTeardown(stopSession);
    return session;
}

export { createFakeRun as _make_fake_run, openLiveTmuxSession as live_tmux_session };

