import { tmux_lib_internal, type RunResult } from "../tmuxLibInternal.ts";
import { executeRealTmux } from "./testTmuxLibHelpersA.ts";

// Setup helper: shell out to real tmux to check session existence.
export function existsTmuxSession(name: string): boolean {
    return executeRealTmux("has-session", "-t", name).returncode === 0;
}

// Setup helper: list windows and look for an exact name match.
export function existsTmuxWindow(session: string, window: string): boolean {
    const r: RunResult = executeRealTmux("list-windows", "-t", session, "-F", "#{window_name}");
    if (r.returncode !== 0) {
        return false;
    }
    return tmux_lib_internal.splitlines(r.stdout).includes(window);
}

// Setup helper: query pane_title via display-message.
export function matchTmuxPaneTitle(target: string, title: string): boolean {
    const r: RunResult = executeRealTmux("display-message", "-p", "-t", target, "#{pane_title}");
    return r.returncode === 0 && tmux_lib_internal.strip(r.stdout) === title;
}

// Setup helper: read tmux option value, empty string on miss.
export function getTmuxOption(target: string, opt: string): string {
    const r: RunResult = executeRealTmux("show-options", "-t", target, "-v", opt);
    return r.returncode === 0 ? tmux_lib_internal.strip(r.stdout) : "";
}

// Teardown helper: best-effort session kill.
export function stopTmuxSession(name: string): void {
    executeRealTmux("kill-session", "-t", name);
}
