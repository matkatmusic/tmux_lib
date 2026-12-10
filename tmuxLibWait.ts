import { tmux_lib } from "./tmuxLib.ts";
import { executeReadinessPoll, isTrustPromptScreen, sendDialogKeys } from "./tmuxLibWaitReadiness.ts";

interface TurnState {
    has_grown: boolean;
    quiet_since: number | undefined;
    watch_match: string | undefined;
    screen: string;
}

function findWatchMatch(screen: string, watch_regex: RegExp | undefined, watch_match: string | undefined): string | undefined {
    const hasWatchRegex: boolean = watch_regex !== undefined;
    const hasNoWatchMatch: boolean = watch_match === undefined;
    const shouldWatch: boolean = hasWatchRegex && hasNoWatchMatch;
    if (!shouldWatch) {
        return watch_match;
    }
    const found: RegExpMatchArray | null = screen.match(watch_regex!);
    return found ? found[0] : watch_match;
}

function applyActivity(state: TurnState, check_activity: () => boolean): void {
    const hasActivity: boolean = check_activity();
    if (hasActivity) {
        state.has_grown = true;
        state.quiet_since = undefined;
    }
}

function executeTurnDialog(pane_target: string, state: TurnState): boolean {
    const answeredDialog: boolean = tmux_lib.tmux_answerDialog(pane_target, state.screen);
    if (answeredDialog) {
        state.quiet_since = undefined;
        tmux_lib.sleep(1);
    }
    return answeredDialog;
}

function computeQuietSince(state: TurnState, busy_regex: RegExp): number | undefined {
    const busyIndex: number = state.screen.search(busy_regex);
    const isBusy: boolean = busyIndex !== -1;
    if (isBusy) {
        return undefined;
    }
    const isNotQuietYet: boolean = state.quiet_since === undefined;
    const startsQuiet: boolean = state.has_grown && isNotQuietYet;
    return startsQuiet ? Date.now() : state.quiet_since;
}

function isQuietSettled(quiet_since: number | undefined, settle_seconds: number): boolean {
    const hasQuietStart: boolean = quiet_since !== undefined;
    if (!hasQuietStart) {
        return false;
    }
    const quietMs: number = Date.now() - quiet_since!;
    return quietMs >= settle_seconds * 1000;
}

function executeTurnPoll(pane_target: string, state: TurnState, busy_regex: RegExp, settle_seconds: number, check_activity: () => boolean, watch_regex: RegExp | undefined): boolean {
    state.screen = tmux_lib.tmux_capturePane(pane_target);
    state.watch_match = findWatchMatch(state.screen, watch_regex, state.watch_match);
    applyActivity(state, check_activity);
    const answeredDialog: boolean = executeTurnDialog(pane_target, state);
    if (answeredDialog) {
        return false;
    }
    state.quiet_since = computeQuietSince(state, busy_regex);
    const hasSettled: boolean = isQuietSettled(state.quiet_since, settle_seconds);
    if (!hasSettled) {
        tmux_lib.sleep(0.5);
    }
    return hasSettled;
}

// Answers a dialog in `screen` with Down, Enter or Right. True if a dialog was shown.
function tmux_sendDialogAnswer(pane_target: string, screen: string): boolean {
    const is_trust_prompt: boolean = isTrustPromptScreen(screen);
    const is_review_screen: boolean = screen.includes("Ready to submit your answers?");
    const is_dialog: boolean = screen.includes("Esc to cancel") || is_trust_prompt || is_review_screen;
    sendDialogKeys(pane_target, screen, is_trust_prompt, is_dialog);
    return is_dialog;
}

// Polls for the ready glyph, answering dialogs; throws if signed out. Returns 0 when ready, 1 after timeout_seconds.
function tmux_waitForClaudeReadiness(pane_id: string, timeout_seconds: number = 120, poll_seconds: number = 1, dialog_wait_seconds: number = 2): number {
    const polls: number = Math.ceil(timeout_seconds / poll_seconds);
    for (let i: number = 0; i < polls; i++) {
        const content: string = tmux_lib.tmux_capturePane(pane_id);
        const isReady: boolean = executeReadinessPoll(pane_id, content, poll_seconds, dialog_wait_seconds);
        if (isReady) {
            return 0;
        }
    }
    tmux_lib.stderrWrite(`[tmux-launcher] tmux_waitForClaudeReadiness: timed out after ${timeout_seconds}s waiting for pane '${pane_id}'\n`);
    return 1;
}

// Waits for the pane to settle after activity. Returns the first watch_regex match.
function tmux_waitForTurnEnd(pane_target: string, busy_regex: RegExp, settle_seconds: number, timeout_seconds: number, check_activity: () => boolean, watch_regex: RegExp | undefined = undefined): string | undefined {
    const state: TurnState = { has_grown: false, quiet_since: undefined, watch_match: undefined, screen: "" };
    const deadline: number = Date.now() + timeout_seconds * 1000;
    while (Date.now() < deadline) {
        const hasSettled: boolean = executeTurnPoll(pane_target, state, busy_regex, settle_seconds, check_activity, watch_regex);
        if (hasSettled) {
            return state.watch_match;
        }
    }
    throw new Error(`turn did not end in pane ${pane_target}. Pane:\n${state.screen}`);
}

// Polls once a second until the pane is gone, answering dialogs. Returns true if it closed, false on timeout.
function tmux_waitForPaneClose(pane_target: string, timeout_seconds: number): boolean {
    const deadline: number = Date.now() + timeout_seconds * 1000;
    while (Date.now() < deadline) {
        const paneExists: boolean = tmux_lib.tmux_paneExists(pane_target);
        if (!paneExists) {
            return true;
        }
        tmux_lib.tmux_answerDialog(pane_target, tmux_lib.tmux_capturePane(pane_target));
        tmux_lib.sleep(1);
    }
    return false;
}

interface TmuxLibWait {
    tmux_answerDialog: typeof tmux_sendDialogAnswer;
    tmux_waitForClaudeReadiness: typeof tmux_waitForClaudeReadiness;
    tmux_waitForTurnEnd: typeof tmux_waitForTurnEnd;
    tmux_waitForPaneClose: typeof tmux_waitForPaneClose;
}

export function getTmuxLibWait(): TmuxLibWait {
    return {
        tmux_answerDialog: tmux_sendDialogAnswer,
        tmux_waitForClaudeReadiness,
        tmux_waitForTurnEnd,
        tmux_waitForPaneClose,
    };
}
