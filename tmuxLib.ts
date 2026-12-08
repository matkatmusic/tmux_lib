import { tmux_lib_internal, type BytesRunOptions, type RunFn, type TextRunOptions } from "./tmuxLibInternal.ts";
import { getTmuxLibLayout } from "./tmuxLibLayout.ts";
import { getTmuxLibOptions } from "./tmuxLibOptions.ts";
import { getTmuxLibPane } from "./tmuxLibPane.ts";
import { getTmuxLibPy } from "./tmuxLibPy.ts";
import { getTmuxLibSend } from "./tmuxLibSend.ts";
import { getTmuxLibSession } from "./tmuxLibSession.ts";
import { getTmuxLibWait } from "./tmuxLibWait.ts";
import { getTmuxLibWindow } from "./tmuxLibWindow.ts";

type TmuxLibBaseMembers = ReturnType<typeof getTmuxLibPy>
    & ReturnType<typeof getTmuxLibOptions>
    & ReturnType<typeof getTmuxLibSession>
    & ReturnType<typeof getTmuxLibWindow>
    & ReturnType<typeof getTmuxLibPane>
    & ReturnType<typeof getTmuxLibLayout>
    & ReturnType<typeof getTmuxLibSend>
    & ReturnType<typeof getTmuxLibWait>;

type TmuxLibBaseConstructor = (new () => object) & TmuxLibBaseMembers;

function validateTailCallsAreOff(): void {
    if (process.env.BUN_JSC_useTailCalls !== "0") {
        throw new Error(
            "Start Bun with BUN_JSC_useTailCalls=0. Bun drops the stack frame of a function that ends with `return f()`, so callerName() would name the wrong caller.",
        );
    }
}

// The members of every tmux_lib_* part become static members of the base class.
function buildTmuxLibBase(): TmuxLibBaseConstructor {
    validateTailCallsAreOff();
    class TmuxLibBase {
    }
    Object.assign(TmuxLibBase, getTmuxLibPy(), getTmuxLibOptions(), getTmuxLibSession(), getTmuxLibWindow(), getTmuxLibPane(), getTmuxLibLayout(), getTmuxLibSend(), getTmuxLibWait());
    return TmuxLibBase as unknown as TmuxLibBaseConstructor;
}

function executeInternalRun(argv: string[], options: BytesRunOptions | TextRunOptions): unknown {
    return tmux_lib_internal.run(argv, options as BytesRunOptions);
}

function sleepForSeconds(seconds: number): void {
    Bun.sleepSync(seconds * 1000);
}

function writeToStderr(text: string): void {
    process.stderr.write(text);
}

function writeToStdout(text: string): void {
    process.stdout.write(text);
}

export class tmux_lib extends buildTmuxLibBase() {
    // Re-exports of tmux_lib_internal (Python: `from tmux_lib_internal import ...`).
    public static _tmux_default_runner = tmux_lib_internal._tmux_default_runner;
    public static _tmux_run = tmux_lib_internal._tmux_run;
    public static _tmux_session_exists = tmux_lib_internal._tmux_session_exists;
    public static _tmux_default_send = tmux_lib_internal._tmux_default_send;
    public static _tmux_live_pane_ids = tmux_lib_internal._tmux_live_pane_ids;
    public static _tmux_kill_pane = tmux_lib_internal._tmux_kill_pane;
    public static _tmux_paneCurrentCommand = tmux_lib_internal._tmux_paneCurrentCommand;
    public static _tmux_listLivePaneIds = tmux_lib_internal._tmux_listLivePaneIds;

    // Side-effect seams (Python: subprocess.run, time.sleep, print(file=sys.stderr), print).
    public static run: RunFn = executeInternalRun as RunFn;
    public static sleep = sleepForSeconds;
    public static stderrWrite = writeToStderr;
    public static stdoutWrite = writeToStdout;

    // Stand-in for the Python call stack: running tmux_* function names, innermost last.
}

// // Track the running tmux_* function names in callStack so callerName() can report the caller.
