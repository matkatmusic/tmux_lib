import { tmux_lib } from "./tmuxLib.ts";

// Runs `tmux new-session -s <name>` attached to this terminal; blocks until it ends. Extra args pass through.
export function tmux_createAttachedSession(session_name: string, ...extra_args: string[]): number {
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
export function tmux_createMissingSession(session: string, window: string, cwd: string, keepalive_cmd: string, keepalive_title: string): number {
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
