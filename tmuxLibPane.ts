import { writeFileSync } from "node:fs";
import { tmux_lib } from "./tmuxLib.ts";
import { type RunResult } from "./tmuxLibInternal.ts";

// Splits <target> with split-window; passes extra args. Prints stdout on success, logs stderr on failure.
function tmux_createPane(target: string, ...extra_args: string[]): number {
    const cmd: string[] = ["tmux", "split-window", "-t", target, ...extra_args];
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

// Kills the tmux pane identified by `pane_target` via `tmux kill-pane -t <target>`.
function tmux_closePane(pane_target: string): number {
    const cmd: string[] = ["tmux", "kill-pane", "-t", pane_target];
    const result: RunResult = tmux_lib.run(cmd, { capture_output: true, text: true, check: false });
    if (result.returncode !== 0) {
        const caller: string = tmux_lib.callerName();
        const combined: string = (result.stdout || "") + (result.stderr || "");
        tmux_lib.stderrWrite(`[${caller}] command '${cmd.join(" ")}' failed: ${combined}\n`);
    }
    return result.returncode;
}

// Captures a pane's visible text; scrollback_lines adds history via `-S -<lines>`. Returns "" on failure.
function tmux_readPaneText(pane_target: string, scrollback_lines: number | undefined = undefined): string {
    const cmd: string[] = ["tmux", "capture-pane", "-p", "-t", pane_target];
    if (scrollback_lines !== undefined) {
        cmd.push("-S", `-${scrollback_lines}`);
    }
    const result: RunResult = tmux_lib.run(cmd, { capture_output: true, text: true, check: false });
    if (result.returncode !== 0) {
        const caller: string = tmux_lib.callerName();
        const combined: string = (result.stdout || "") + (result.stderr || "");
        tmux_lib.stderrWrite(`[${caller}] command '${cmd.join(" ")}' failed: ${combined}\n`);
        return "";
    }
    return result.stdout || "";
}

function buildListPanesCommand(target: string, extra_args: string[]): string[] {
    if (extra_args.length === 0) {
        return ["tmux", "list-panes", "-t", target, "-F", "#{pane_id} #{pane_title}"];
    }
    return ["tmux", "list-panes", "-t", target, ...extra_args];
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

// Lists panes for a target: default "<pane_id> <pane_title>" per pane; extras replace -F verbatim.
function tmux_listPanes(target: string, ...extra_args: string[]): string[] {
    const cmd: string[] = buildListPanesCommand(target, extra_args);
    const result: RunResult = tmux_lib.run(cmd, { capture_output: true, text: true, check: false });
    if (result.returncode !== 0) {
        const caller: string = tmux_lib.callerName();
        const combined: string = (result.stdout || "") + (result.stderr || "");
        tmux_lib.stderrWrite(`[${caller}] command '${cmd.join(" ")}' failed: ${combined}\n`);
        return [];
    }
    return filterNonEmptyLines(result.stdout || "");
}

// Selects a pane via `tmux select-pane -t <target>`; returns the exit code, logging failure with the caller name.
function tmux_selectPane(pane_target: string): number {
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
function tmux_setPaneTitle(pane_target: string, title: string): number {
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
function tmux_matchPaneTitle(target: string, title: string): number {
    const titles: string[] = tmux_lib.tmux_listPanes(target, "-F", "#{pane_title}");
    return titles.includes(title) ? 0 : 1;
}

// Kills every pane in the target's window except the target, via `tmux kill-pane -a -t <target>`.
function tmux_closeOtherPanes(pane_target: string): number {
    const cmd: string[] = ["tmux", "kill-pane", "-a", "-t", pane_target];
    const result: RunResult = tmux_lib.run(cmd, { capture_output: true, text: true, check: false });
    if (result.returncode !== 0) {
        const caller: string = tmux_lib.callerName();
        const combined: string = (result.stdout || "") + (result.stderr || "");
        tmux_lib.stderrWrite(`[${caller}] command '${cmd.join(" ")}' failed: ${combined}\n`);
    }
    return result.returncode;
}

// True if tmux still finds the pane.
function tmux_existsPane(pane_target: string): boolean {
    const cmd: string[] = ["tmux", "display-message", "-p", "-t", pane_target, "#{pane_id}"];
    const result: RunResult = tmux_lib.run(cmd, { capture_output: true, text: true, check: false });
    return result.returncode === 0;
}

// Writes the pane's visible text to `path`.
function tmux_writePaneToFile(pane_target: string, path: string): void {
    writeFileSync(path, tmux_lib.tmux_capturePane(pane_target));
}

interface TmuxLibPane {
    tmux_newPane: typeof tmux_createPane;
    tmux_killPane: typeof tmux_closePane;
    tmux_capturePane: typeof tmux_readPaneText;
    tmux_listPanes: typeof tmux_listPanes;
    tmux_selectPane: typeof tmux_selectPane;
    tmux_setPaneTitle: typeof tmux_setPaneTitle;
    tmux_paneHasTitle: typeof tmux_matchPaneTitle;
    tmux_killOtherPanes: typeof tmux_closeOtherPanes;
    tmux_paneExists: typeof tmux_existsPane;
    tmux_capturePaneToFile: typeof tmux_writePaneToFile;
}

export function getTmuxLibPane(): TmuxLibPane {
    return {
        tmux_newPane: tmux_createPane,
        tmux_killPane: tmux_closePane,
        tmux_capturePane: tmux_readPaneText,
        tmux_listPanes,
        tmux_selectPane,
        tmux_setPaneTitle,
        tmux_paneHasTitle: tmux_matchPaneTitle,
        tmux_killOtherPanes: tmux_closeOtherPanes,
        tmux_paneExists: tmux_existsPane,
        tmux_capturePaneToFile: tmux_writePaneToFile,
    };
}
