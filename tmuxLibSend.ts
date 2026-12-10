import { tmux_lib } from "./tmuxLib.ts";
import { tmux_lib_internal, type RunResult } from "./tmuxLibInternal.ts";

// Sends <text> as keystrokes via `tmux send-keys -t <target> <text>`; does NOT append Enter.
function tmux_sendKeys(pane_target: string, text: string): number {
    const cmd: string[] = ["tmux", "send-keys", "-t", pane_target, text];
    const result: RunResult = tmux_lib.run(cmd, { capture_output: true, text: true, check: false });
    if (result.returncode !== 0) {
        const caller: string = tmux_lib.callerName();
        const combined: string = (result.stdout || "") + (result.stderr || "");
        tmux_lib.stderrWrite(`[${caller}] command '${cmd.join(" ")}' failed: ${combined}\n`);
    }
    return result.returncode;
}

// Sends the literal `Enter` keystroke token to a pane via `tmux send-keys -t <target> Enter`.
function tmux_sendEnter(pane_target: string): number {
    const cmd: string[] = ["tmux", "send-keys", "-t", pane_target, "Enter"];
    const result: RunResult = tmux_lib.run(cmd, { capture_output: true, text: true, check: false });
    if (result.returncode !== 0) {
        const caller: string = tmux_lib.callerName();
        const combined: string = (result.stdout || "") + (result.stderr || "");
        tmux_lib.stderrWrite(`[${caller}] command '${cmd.join(" ")}' failed: ${combined}\n`);
    }
    return result.returncode;
}

// Sends the literal `C-c` (Ctrl-C) token to a pane via `tmux send-keys -t <target> C-c`.
function tmux_sendCtrlC(pane_target: string): number {
    const cmd: string[] = ["tmux", "send-keys", "-t", pane_target, "C-c"];
    const result: RunResult = tmux_lib.run(cmd, { capture_output: true, text: true, check: false });
    if (result.returncode !== 0) {
        const caller: string = tmux_lib.callerName();
        const combined: string = (result.stdout || "") + (result.stderr || "");
        tmux_lib.stderrWrite(`[${caller}] command '${cmd.join(" ")}' failed: ${combined}\n`);
    }
    return result.returncode;
}

// True if the pane's input box still holds unsubmitted text: the LAST visible `❯` line has content.
function tmux_isInputBoxHoldingText(pane_target: string): boolean {
    const content: string = tmux_lib.tmux_capturePane(pane_target);
    let lastGlyphRest: string = "";
    for (const line of tmux_lib_internal.splitlines(content)) {
        const stripped: string = tmux_lib_internal.strip(line);
        const startsWithGlyph: boolean = stripped.startsWith("❯");
        if (startsWithGlyph) {
            lastGlyphRest = tmux_lib_internal.strip(stripped.slice(1));
        }
    }
    return lastGlyphRest !== "";
}

function waitThenCheckInputBox(pane_target: string): boolean {
    tmux_lib.sleep(1.0);
    return tmux_lib.tmux_inputBoxHoldsText(pane_target);
}

// Sends text, then Enter; resends Enter up to 4 times while text remains. Returns first failure code.
function tmux_sendAndSubmit(pane_target: string, text: string): number {
    const rc1: number = tmux_lib.tmux_sendKeys(pane_target, text);
    if (rc1 !== 0)
        return rc1;
    tmux_lib.sleep(0.5);
    let rc: number = tmux_lib.tmux_sendEnter(pane_target);
    for (let i: number = 0; i < 4; i++) {
        const holdsText: boolean = waitThenCheckInputBox(pane_target);
        if (!holdsText) {
            break;
        }
        rc = tmux_lib.tmux_sendEnter(pane_target);
    }
    return rc;
}

function writeCancelNotice(label: string | undefined, attempts: number): void {
    const wasRetried: boolean = attempts > 1;
    const hasLabel: boolean = Boolean(label);
    const shouldLog: boolean = wasRetried && hasLabel;
    if (shouldLog) {
        tmux_lib.stdoutWrite(`[tmux] cancelled in-progress work: ${label} (${attempts} Ctrl-C's)\n`);
    }
}

// Sends Ctrl-C up to 5 times until the pane shows 'Ctrl-C', then submits text; logs label when retried.
function tmux_sendCancelThenText(pane_target: string, text: string, label: string | undefined = undefined): number {
    const MAX_ATTEMPTS: number = 5;
    let attempts: number = 0;
    for (let i: number = 1; i <= MAX_ATTEMPTS; i++) {
        attempts = i;
        tmux_lib.tmux_sendCtrlC(pane_target);
        tmux_lib.sleep(0.2);
        const showsCtrlC: boolean = tmux_lib.tmux_capturePane(pane_target).includes("Ctrl-C");
        if (showsCtrlC) {
            break;
        }
    }
    writeCancelNotice(label, attempts);
    return tmux_lib.tmux_sendAndSubmit(pane_target, text);
}

interface TmuxLibSend {
    tmux_sendKeys: typeof tmux_sendKeys;
    tmux_sendEnter: typeof tmux_sendEnter;
    tmux_sendCtrlC: typeof tmux_sendCtrlC;
    tmux_inputBoxHoldsText: typeof tmux_isInputBoxHoldingText;
    tmux_sendAndSubmit: typeof tmux_sendAndSubmit;
    tmux_cancelAndSend: typeof tmux_sendCancelThenText;
}

export function getTmuxLibSend(): TmuxLibSend {
    return {
        tmux_sendKeys,
        tmux_sendEnter,
        tmux_sendCtrlC,
        tmux_inputBoxHoldsText: tmux_isInputBoxHoldingText,
        tmux_sendAndSubmit,
        tmux_cancelAndSend: tmux_sendCancelThenText,
    };
}
