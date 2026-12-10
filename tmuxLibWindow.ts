import { tmux_lib } from "./tmuxLib.ts";
import { type RunResult } from "./tmuxLibInternal.ts";

// Creates a tmux window <window_name> in <session_name>; extra args pass through after `-t <s> -n <w>`.
function tmux_createWindow(session_name: string, window_name: string, ...extra_args: string[]): number {
    const sessionId: string | undefined = tmux_lib.tmux_findSessionIdByName(session_name);
    // Missing session: "=name:" is an exact match, so tmux reports its own error.
    const target: string = sessionId === undefined ? `=${session_name}:` : `${sessionId}:`;
    const cmd: string[] = ["tmux", "new-window", "-t", target, "-n", window_name, ...extra_args];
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

// Kills the tmux window identified by `window_target` via `tmux kill-window -t <target>`.
function tmux_closeWindow(window_target: string): number {
    const cmd: string[] = ["tmux", "kill-window", "-t", window_target];
    const result: RunResult = tmux_lib.run(cmd, { capture_output: true, text: true, check: false });
    if (result.returncode !== 0) {
        const caller: string = tmux_lib.callerName();
        const combined: string = (result.stdout || "") + (result.stderr || "");
        tmux_lib.stderrWrite(`[${caller}] command '${cmd.join(" ")}' failed: ${combined}\n`);
    }
    return result.returncode;
}

function getListWindowsArgs(extra_args: string[]): string[] {
    if (extra_args.length === 0) {
        return ["-F", "#{window_index} #{window_name}"];
    }
    return extra_args;
}

function filterNonEmptyLines(text: string): string[] {
    const nonEmptyLines: string[] = [];
    for (const line of text.split("\n")) {
        if (line !== "") {
            nonEmptyLines.push(line);
        }
    }
    return nonEmptyLines;
}

// Lists a session's windows as "<index> <name>"; extra arguments replace that default format.
function tmux_listWindows(session_name: string, ...extra_args: string[]): string[] {
    const sessionId: string | undefined = tmux_lib.tmux_findSessionIdByName(session_name);
    const target: string = sessionId === undefined ? `=${session_name}` : sessionId;
    const listArgs: string[] = getListWindowsArgs(extra_args);
    const cmd: string[] = ["tmux", "list-windows", "-t", target, ...listArgs];
    const result: RunResult = tmux_lib.run(cmd, { capture_output: true, text: true, check: false });
    if (result.returncode !== 0) {
        const caller: string = tmux_lib.callerName();
        const combined: string = (result.stdout || "") + (result.stderr || "");
        tmux_lib.stderrWrite(`[${caller}] command '${cmd.join(" ")}' failed: ${combined}\n`);
        return [];
    }
    return filterNonEmptyLines(result.stdout || "");
}

// Probes whether session has a window with EXACT given name; returns 0 if exists, 1 if not.
function tmux_existsWindowNamed(session_name: string, window_name: string): number {
    const windows: string[] = tmux_lib.tmux_listWindows(session_name, "-F", "#{window_name}");
    return windows.includes(window_name) ? 0 : 1;
}

interface TmuxLibWindow {
    tmux_newWindow: typeof tmux_createWindow;
    tmux_killWindow: typeof tmux_closeWindow;
    tmux_listWindows: typeof tmux_listWindows;
    tmux_windowExists: typeof tmux_existsWindowNamed;
}

export function getTmuxLibWindow(): TmuxLibWindow {
    return {
        tmux_newWindow: tmux_createWindow,
        tmux_killWindow: tmux_closeWindow,
        tmux_listWindows,
        tmux_windowExists: tmux_existsWindowNamed,
    };
}
