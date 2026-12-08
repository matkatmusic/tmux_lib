import { tmux_lib } from "./tmuxLib.ts";
import { type RunResult } from "./tmuxLibInternal.ts";

function logFailedCommand(caller: string, cmd: string[], result: RunResult): void {
    const combined: string = (result.stdout || "") + (result.stderr || "");
    tmux_lib.stderrWrite(`[${caller}] command '${cmd.join(" ")}' failed: ${combined}\n`);
}

function findSessionIdInLine(line: string, session_name: string): string | undefined {
    const firstSpace: number = line.indexOf(" ");
    if (firstSpace === -1) {
        return undefined;
    }
    const lineSessionName: string = line.slice(firstSpace + 1);
    if (lineSessionName === session_name) {
        return line.slice(0, firstSpace);
    }
    return undefined;
}

// Finds a session id by exact name. `-t <name>` prefix-matches and reads dots as separators.
function tmux_findSessionIdByName(session_name: string): string | undefined {
    const cmd: string[] = ["tmux", "list-sessions", "-F", "#{session_id} #{session_name}"];
    const result: RunResult = tmux_lib.run(cmd, { capture_output: true, text: true, check: false });
    if (result.returncode !== 0) {
        return undefined;
    }
    for (const line of (result.stdout || "").split("\n")) {
        const sessionId: string | undefined = findSessionIdInLine(line, session_name);
        if (sessionId !== undefined) {
            return sessionId;
        }
    }
    return undefined;
}

function isUnexpectedExitCode(returncode: number): boolean {
    const notZero: boolean = returncode !== 0;
    const notOne: boolean = returncode !== 1;
    return notZero && notOne;
}

// Checks if a tmux session exists. Returns 0 or 1 silently; other codes log to stderr.
function tmux_hasSession(session_name: string): number {
    const sessionId: string | undefined = tmux_lib.tmux_findSessionIdByName(session_name);
    if (sessionId === undefined) {
        return 1;
    }
    const cmd: string[] = ["tmux", "has-session", "-t", sessionId];
    const result: RunResult = tmux_lib.run(cmd, { capture_output: true, text: true, check: false });
    const unexpectedCode: boolean = isUnexpectedExitCode(result.returncode);
    if (unexpectedCode) {
        const caller: string = tmux_lib.callerName();
        logFailedCommand(caller, cmd, result);
    }
    return result.returncode;
}

// Creates a detached tmux session named <session_name>; extra args pass through after `-d -s <name>`.
function tmux_newSession(session_name: string, ...extra_args: string[]): number {
    const cmd: string[] = ["tmux", "new-session", "-d", "-s", session_name, ...extra_args];
    const result: RunResult = tmux_lib.run(cmd, { capture_output: true, text: true, check: false });
    if (result.returncode !== 0) {
        const caller: string = tmux_lib.callerName();
        logFailedCommand(caller, cmd, result);
    }
    return result.returncode;
}

// Kills the tmux session named `session_name` via `tmux kill-session -t <name>`.
function tmux_killSession(session_name: string): number {
    const sessionId: string | undefined = tmux_lib.tmux_findSessionIdByName(session_name);
    // Missing session: "=name" is an exact match, so tmux reports its own error and never kills a longer-named session.
    const target: string = sessionId === undefined ? `=${session_name}` : sessionId;
    const cmd: string[] = ["tmux", "kill-session", "-t", target];
    const result: RunResult = tmux_lib.run(cmd, { capture_output: true, text: true, check: false });
    if (result.returncode !== 0) {
        const caller: string = tmux_lib.callerName();
        logFailedCommand(caller, cmd, result);
    }
    return result.returncode;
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

// Lists clients attached to a session, one per line; [] on failure, with a caller-named stderr log.
function tmux_listClients(session_name: string): string[] {
    const sessionId: string | undefined = tmux_lib.tmux_findSessionIdByName(session_name);
    const target: string = sessionId === undefined ? `=${session_name}` : sessionId;
    const cmd: string[] = ["tmux", "list-clients", "-t", target];
    const result: RunResult = tmux_lib.run(cmd, { capture_output: true, text: true, check: false });
    if (result.returncode !== 0) {
        const caller: string = tmux_lib.callerName();
        logFailedCommand(caller, cmd, result);
        return [];
    }
    return filterNonEmptyLines(result.stdout || "");
}

// Runs `tmux new-session -s <name>` attached to this terminal; blocks until it ends. Extra args pass through.
function tmux_newAttachedSession(session_name: string, ...extra_args: string[]): number {
    const cmd: string[] = ["tmux", "new-session", "-s", session_name, ...extra_args];
    const result: { returncode: number } = tmux_lib.run(cmd, { check: false });
    if (result.returncode !== 0) {
        const caller: string = tmux_lib.callerName();
        tmux_lib.stderrWrite(`[${caller}] command '${cmd.join(" ")}' failed\n`);
    }
    return result.returncode;
}

function createSessionWithKeepalive(session: string, window: string, cwd: string, keepalive_cmd: string, keepalive_title: string): void {
    tmux_lib.tmux_newSession(session, "-n", window, "-c", cwd, keepalive_cmd);
    tmux_lib.tmux_setOptionForTarget(session, "remain-on-exit", "off");
    tmux_lib.tmux_setOptionForTarget(session, "mouse", "on");
    tmux_lib.tmux_setOptionForTarget(session, "pane-border-status", "top");
    tmux_lib.tmux_setOptionForTarget(session, "pane-border-format", " #{pane_title} ");
    tmux_lib.tmux_setPaneTitle(`${session}:${window}.0`, keepalive_title);
}

function createWindowWithKeepalive(session: string, window: string, cwd: string, keepalive_cmd: string, keepalive_title: string): void {
    tmux_lib.tmux_newWindow(session, window, "-c", cwd, keepalive_cmd);
    tmux_lib.tmux_setPaneTitle(`${session}:${window}.0`, keepalive_title);
}

// Ensures the session and window exist with a titled keepalive pane; applies options on first creation.
function tmux_ensureSession(session: string, window: string, cwd: string, keepalive_cmd: string, keepalive_title: string): number {
    const hasSession: number = tmux_lib.tmux_hasSession(session);
    if (hasSession !== 0) {
        createSessionWithKeepalive(session, window, cwd, keepalive_cmd, keepalive_title);
        return 0;
    }
    const windowExists: number = tmux_lib.tmux_windowExists(session, window);
    if (windowExists !== 0) {
        createWindowWithKeepalive(session, window, cwd, keepalive_cmd, keepalive_title);
        return 0;
    }
    tmux_lib.tmux_ensureKeepalivePane(`${session}:${window}`, cwd, keepalive_cmd, keepalive_title);
    return 0;
}

interface TmuxLibSession {
    tmux_findSessionIdByName: typeof tmux_findSessionIdByName;
    tmux_hasSession: typeof tmux_hasSession;
    tmux_newSession: typeof tmux_newSession;
    tmux_killSession: typeof tmux_killSession;
    tmux_listClients: typeof tmux_listClients;
    tmux_newAttachedSession: typeof tmux_newAttachedSession;
    tmux_ensureSession: typeof tmux_ensureSession;
}

export function getTmuxLibSession(): TmuxLibSession {
    return {
        tmux_findSessionIdByName,
        tmux_hasSession,
        tmux_newSession,
        tmux_killSession,
        tmux_listClients,
        tmux_newAttachedSession,
        tmux_ensureSession,
    };
}
