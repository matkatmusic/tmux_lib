import { tmux_lib } from "./tmuxLib.ts";
import { type RunResult } from "./tmuxLibInternal.ts";

// Selects a pane via `tmux select-pane -t <target>`; returns the exit code, logging failure with the caller name.
export function tmux_selectPane(pane_target: string): number {
    const cmd: string[] = ["tmux", "select-pane", "-t", pane_target];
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

// Sets a pane's title via `tmux select-pane -t <target> -T <title>`.
export function tmux_setPaneTitle(pane_target: string, title: string): number {
    const cmd: string[] = ["tmux", "select-pane", "-t", pane_target, "-T", title];
    const result: RunResult = tmux_lib.run(cmd, { capture_output: true, text: true, check: false });
    if (result.returncode !== 0) {
        const caller: string = tmux_lib.callerName();
        const combined: string = (result.stdout || "") + (result.stderr || "");
        tmux_lib.stderrWrite(`[${caller}] command '${cmd.join(" ")}' failed: ${combined}\n`);
    }
    return result.returncode;
}

// Probes whether ANY pane in target has the EXACT given title; returns 0 if exists, 1 if not.
export function tmux_matchPaneTitle(target: string, title: string): number {
    const titles: string[] = tmux_lib.tmux_listPanes(target, "-F", "#{pane_title}");
    return titles.includes(title) ? 0 : 1;
}
