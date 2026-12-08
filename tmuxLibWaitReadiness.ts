import { tmux_lib } from "./tmuxLib.ts";

export function isTrustPromptScreen(screen: string): boolean {
    const lowered: string = screen.toLowerCase();
    return lowered.includes("trust this folder") || lowered.includes("trust the files");
}

function sendMultiSelectKeys(pane_target: string, screen: string): void {
    const has_checked_option: boolean = screen.includes("[✔] ");
    if (!has_checked_option) {
        tmux_lib.tmux_sendEnter(pane_target);
    }
    tmux_lib.tmux_sendKeys(pane_target, "Right");
}

export function sendDialogKeys(pane_target: string, screen: string, is_trust_prompt: boolean, is_dialog: boolean): void {
    const shouldPressDown: boolean = is_trust_prompt && screen.includes("❯ No, exit");
    const is_multi_select: boolean = is_dialog && (screen.includes("[ ] ") || screen.includes("[✔] "));
    if (shouldPressDown) {
        tmux_lib.tmux_sendKeys(pane_target, "Down");
    }
    else if (is_multi_select) {
        sendMultiSelectKeys(pane_target, screen);
    }
    else if (is_dialog) {
        tmux_lib.tmux_sendEnter(pane_target);
    }
}

function validateSignedIn(pane_id: string, content: string): void {
    for (const line of content.split("\n")) {
        const isExpiryWarning: boolean = line.includes("Your login expires in");
        if (isExpiryWarning) {
            continue;
        }
        const lowered: string = line.toLowerCase();
        const hasLoginMethod: boolean = lowered.includes("login method");
        const hasLoginPath: boolean = lowered.includes("/login");
        const isSignedOut: boolean = hasLoginMethod || hasLoginPath;
        if (isSignedOut) {
            throw new Error(`Claude is signed out in pane ${pane_id}. Sign in once, then try again.`);
        }
    }
}

export function executeReadinessPoll(pane_id: string, content: string, poll_seconds: number, dialog_wait_seconds: number): boolean {
    validateSignedIn(pane_id, content);
    const answeredDialog: boolean = tmux_lib.tmux_answerDialog(pane_id, content);
    if (answeredDialog) {
        tmux_lib.sleep(dialog_wait_seconds);
        return false;
    }
    const isReady: boolean = content.includes("❯");
    if (!isReady) {
        tmux_lib.sleep(poll_seconds);
    }
    return isReady;
}
