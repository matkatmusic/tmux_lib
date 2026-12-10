import {
    CalledProcessError,
    FileNotFoundError,
    IndexError,
    LookupError,
    NotADirectoryError,
    OSError,
    PermissionError,
    SubprocessError,
    ValueError,
} from "./tmuxLibInternalErrors.ts";
import { UnicodeDecodeError, UnicodeEncodeError, UnicodeError } from "./tmuxLibInternalUnicode.ts";
import { executeRun, type BytesRunResult, type RunFn, type RunResult } from "./tmuxLibInternalRun.ts";
import { splitPythonLines, trimPythonWhitespace } from "./tmuxLibInternalText.ts";

export type { BytesRunOptions, BytesRunResult, RunFn, RunResult, TextRunOptions } from "./tmuxLibInternalRun.ts";

export class tmux_lib_internal {
    public static OSError = OSError;
    public static FileNotFoundError = FileNotFoundError;
    public static PermissionError = PermissionError;
    public static NotADirectoryError = NotADirectoryError;
    public static LookupError = LookupError;
    public static IndexError = IndexError;
    public static ValueError = ValueError;
    public static UnicodeError = UnicodeError;
    public static UnicodeDecodeError = UnicodeDecodeError;
    public static UnicodeEncodeError = UnicodeEncodeError;
    public static SubprocessError = SubprocessError;
    public static CalledProcessError = CalledProcessError;

    public static run: RunFn = executeRun as unknown as RunFn;

    public static strip = trimPythonWhitespace;
    public static splitlines = splitPythonLines;

    public static _tmux_default_runner = executeTmuxArgv;
    public static _tmux_run = executeTmuxAndJoinOutput;
    public static _tmux_session_exists = existsTmuxSession;
    public static _tmux_default_send = sendTmuxKeysQuietly;
    public static _tmux_live_pane_ids = listAllLivePaneIds;
    public static _tmux_kill_pane = closeTmuxPane;
    public static _tmux_paneCurrentCommand = getPaneCurrentCommand;
    public static _tmux_listLivePaneIds = listWindowLivePaneIds;
}

function executeTmuxArgv(argv: string[]): number {
    const proc: BytesRunResult = tmux_lib_internal.run(argv, { stdout: "DEVNULL", stderr: "DEVNULL", check: false });
    return proc.returncode;
}

function executeTmuxAndJoinOutput(...args: string[]): string {
    try {
        const result: RunResult = tmux_lib_internal.run(["tmux", ...args], { capture_output: true, text: true });
        return (result.stdout + result.stderr).replace(/\n+$/, "");
    }
    catch (e: unknown) {
        if (e instanceof FileNotFoundError)
            return "(tmux not found)";
        throw e;
    }
}

function existsTmuxSession(session: string): boolean {
    try {
        const result: RunResult = tmux_lib_internal.run(["tmux", "list-sessions", "-F", "#{session_name}"], { capture_output: true, text: true, check: false });
        if (result.returncode !== 0)
            return false;
        return (result.stdout || "").split("\n").includes(session);
    }
    catch (e: unknown) {
        if (e instanceof FileNotFoundError)
            return false;
        throw e;
    }
}

function sendTmuxKeysQuietly(pane: string, keys: string): void {
    tmux_lib_internal.run(["tmux", "send-keys", "-t", pane, keys], { stdout: "DEVNULL", stderr: "DEVNULL", check: false });
}

function closeTmuxPane(pane_id: string): void {
    tmux_lib_internal.run(["tmux", "kill-pane", "-t", pane_id], { capture_output: true, check: false });
}

function executeTextRunOrNullOnOsError(argv: string[]): RunResult | null {
    try {
        return tmux_lib_internal.run(argv, { capture_output: true, text: true, check: false });
    }
    catch (e: unknown) {
        if (e instanceof OSError)
            return null;
        throw e;
    }
}

function collectPaneIds(stdout: string): Set<string> {
    const paneIds: Set<string> = new Set<string>();
    for (const line of tmux_lib_internal.splitlines(stdout)) {
        const stripped: string = tmux_lib_internal.strip(line);
        const isNonEmpty: boolean = stripped !== "";
        if (isNonEmpty)
            paneIds.add(stripped);
    }
    return paneIds;
}

function listPaneIds(argv: string[]): Set<string> {
    const result: RunResult | null = executeTextRunOrNullOnOsError(argv);
    if (result === null)
        return new Set<string>();
    if (result.returncode !== 0)
        return new Set<string>();
    return collectPaneIds(result.stdout);
}

function listAllLivePaneIds(): Set<string> {
    return listPaneIds(["tmux", "list-panes", "-a", "-F", "#{pane_id}"]);
}

function listWindowLivePaneIds(window_target: string): Set<string> {
    return listPaneIds(["tmux", "list-panes", "-t", window_target, "-F", "#{pane_id}"]);
}

function getPaneCurrentCommand(pane_id: string): string {
    const out: RunResult | null = executeTextRunOrNullOnOsError(["tmux", "display-message", "-p", "-t", pane_id, "#{pane_current_command}"]);
    if (out === null)
        return "";
    if (out.returncode !== 0)
        return "";
    return tmux_lib_internal.strip(out.stdout);
}
