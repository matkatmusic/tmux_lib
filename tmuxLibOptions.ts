import { tmux_lib } from "./tmuxLib.ts";
import { tmux_lib_internal, type RunResult } from "./tmuxLibInternal.ts";

// Returns the stdout of `tmux -V`, or undefined when tmux is not installed.
function getTmuxVersionOutput(): string | undefined {
    try {
        const proc: RunResult = tmux_lib.run(["tmux", "-V"], { capture_output: true, text: true, check: false });
        return proc.stdout || "";
    }
    catch (e: unknown) {
        if (e instanceof tmux_lib_internal.FileNotFoundError) {
            return undefined;
        }
        throw e;
    }
}

function parseTmuxVersion(text: string): [bigint, bigint] | undefined {
    const match: RegExpMatchArray | null = text.match(tmux_lib._TMUX_VERSION_RE);
    if (!match) {
        return undefined;
    }
    return [tmux_lib._pyInt(match[1]!), tmux_lib._pyInt(match[2]!)];
}

function getInstalledTmuxVersion(): [bigint, bigint] | undefined {
    const versionOutput: string | undefined = getTmuxVersionOutput();
    if (versionOutput === undefined) {
        return undefined;
    }
    return parseTmuxVersion(versionOutput);
}

// Returns 0 when installed >= required, else 1 with a stderr diagnostic.
function compareInstalledVersionToRequired(installed: [bigint, bigint], required: [bigint, bigint], minimum: string): number {
    const majorLower: boolean = installed[0] < required[0];
    const majorEqual: boolean = installed[0] === required[0];
    const minorLower: boolean = installed[1] < required[1];
    const belowRequired: boolean = majorLower || (majorEqual && minorLower);
    if (belowRequired) {
        const found: string = `${installed[0]}.${installed[1]}`;
        tmux_lib.stderrWrite(`[tmux] tmux ${minimum}+ required (found ${found})\n`);
        return 1;
    }
    return 0;
}

// Returns 0 if the tmux version meets `minimum` (format "M.m"), else 1 with a stderr diagnostic.
function tmux_validateVersion(minimum: string): number {
    const installed: [bigint, bigint] | undefined = getInstalledTmuxVersion();
    if (installed === undefined) {
        tmux_lib.stderrWrite("[tmux] tmux is not installed\n");
        return 1;
    }
    const required: [bigint, bigint] | undefined = parseTmuxVersion(minimum);
    if (required === undefined) {
        tmux_lib.stderrWrite(`[tmux] invalid minimum version: ${minimum}\n`);
        return 1;
    }
    return compareInstalledVersionToRequired(installed, required, minimum);
}

// Runs `tmux set-option` with the args; returns the exit code and logs failure with the caller name.
function tmux_setOption(...args: string[]): number {
    const cmd: string[] = ["tmux", "set-option", ...args];
    const result: RunResult = tmux_lib.run(cmd, { capture_output: true, text: true, check: false });
    if (result.returncode !== 0) {
        const caller: string = tmux_lib.callerName();
        const combined: string = (result.stdout || "") + (result.stderr || "");
        tmux_lib.stderrWrite(`[${caller}] command '${cmd.join(" ")}' failed: ${combined}\n`);
    }
    else if (result.stdout) {
        tmux_lib.stdoutWrite(result.stdout);
    }
    return result.returncode;
}

// Sets a tmux option scoped to a target (session, window, or pane) via the -t flag.
function tmux_setOptionForTarget(target: string, name: string, value: string): number {
    const rc: number = tmux_lib.tmux_setOption("-t", target, name, value); // not a tail call: keeps this frame for callerName
    return rc;
}

// Sets a tmux option in the global scope via the -g flag.
function tmux_setOptionGlobally(name: string, value: string): number {
    const rc: number = tmux_lib.tmux_setOption("-g", name, value);
    return rc;
}

// Sets a window-scoped tmux option on the given window target via the -w -t flags.
function tmux_setOptionForWindow(window_target: string, name: string, value: string): number {
    const rc: number = tmux_lib.tmux_setOption("-w", "-t", window_target, name, value);
    return rc;
}

interface TmuxLibOptions {
    tmux_requireVersion: typeof tmux_validateVersion;
    tmux_setOption: typeof tmux_setOption;
    tmux_setOptionForTarget: typeof tmux_setOptionForTarget;
    tmux_setOptionGlobally: typeof tmux_setOptionGlobally;
    tmux_setOptionForWindow: typeof tmux_setOptionForWindow;
}

export function getTmuxLibOptions(): TmuxLibOptions {
    return {
        tmux_requireVersion: tmux_validateVersion,
        tmux_setOption,
        tmux_setOptionForTarget,
        tmux_setOptionGlobally,
        tmux_setOptionForWindow,
    };
}
