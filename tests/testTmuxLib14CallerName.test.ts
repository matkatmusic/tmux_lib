import { describe, expect, spyOn } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { setStubRun, registerTmuxTest } from "./testTmuxLibHelpersA.ts";
import { getCaptureStreams, installTestHooks } from "./testTmuxLibHelpersC.ts";

function waitWithoutSleeping(): void {}

function getTmuxFailureLog(call: () => unknown): string {
    setStubRun(1, "", "boom");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    const before: number = streams.err().length;
    call();
    return streams.err().slice(before);
}

function executeWindowExists(): unknown {
    return tmux_lib.tmux_windowExists("s", "w");
}

function executePaneHasTitle(): unknown {
    return tmux_lib.tmux_paneHasTitle("t", "title");
}

function executeSetOptionForTarget(): unknown {
    return tmux_lib.tmux_setOptionForTarget("t", "n", "v");
}

function executeSetOptionGlobally(): unknown {
    return tmux_lib.tmux_setOptionGlobally("n", "v");
}

function executeSetOptionForWindow(): unknown {
    return tmux_lib.tmux_setOptionForWindow("w", "n", "v");
}

function executeRetile(): unknown {
    return tmux_lib.tmux_retile("t");
}

function executeInputBoxHoldsText(): unknown {
    return tmux_lib.tmux_inputBoxHoldsText("%1");
}

function executeSendAndSubmit(): unknown {
    return tmux_lib.tmux_sendAndSubmit("%1", "text");
}

function executeCancelAndSend(): unknown {
    return tmux_lib.tmux_cancelAndSend("%1", "text");
}

function executeEnsureKeepalivePane(): unknown {
    return tmux_lib.tmux_ensureKeepalivePane("s:w", "/tmp", "cmd", "title");
}

function executeEnsureSession(): unknown {
    return tmux_lib.tmux_createMissingSession("s", "w", "/tmp", "cmd", "title");
}

function executeWaitForClaudeReadiness(): unknown {
    return tmux_lib.tmux_waitForClaudeReadiness("%1", 1);
}

function executeBackgroundKill(): unknown {
    return tmux_lib._tmux_backgroundKill("%1");
}

function buildFirstNestedLibraryCalls(): Array<[string, () => unknown]> {
    return [
        ["tmux_existsWindowNamed", executeWindowExists],
        ["tmux_matchPaneTitle", executePaneHasTitle],
        ["tmux_setOptionForTarget", executeSetOptionForTarget],
        ["tmux_setOptionGlobally", executeSetOptionGlobally],
        ["tmux_setOptionForWindow", executeSetOptionForWindow],
        ["tmux_applyTiledLayout", executeRetile],
    ];
}

function buildSecondNestedLibraryCalls(): Array<[string, () => unknown]> {
    return [
        ["tmux_isInputBoxHoldingText", executeInputBoxHoldsText],
        ["tmux_sendAndSubmit", executeSendAndSubmit],
        ["tmux_sendCancelThenText", executeCancelAndSend],
        ["tmux_createKeepalivePaneIfAbsent", executeEnsureKeepalivePane],
        ["createSessionWithKeepalive", executeEnsureSession],
        ["tmux_waitForClaudeReadiness", executeWaitForClaudeReadiness],
        ["tmux_closePaneThenRetile", executeBackgroundKill],
    ];
}

function sendKeysFromNamedOuterFunction(): void {
    tmux_lib.tmux_sendKeys("x", "y");
}

function assert_parity_caller_name_is_the_named_outer_function(): void {
    expect(getTmuxFailureLog(sendKeysFromNamedOuterFunction)).toStartWith("[sendKeysFromNamedOuterFunction] command ");
}

function assert_parity_caller_name_is_the_object_method_name(): void {
    const holder = {
        method_caller(): void {
            tmux_lib.tmux_killPane("x");
        },
    };
    function executeHolderMethodCaller(): void {
        holder.method_caller();
    }
    expect(getTmuxFailureLog(executeHolderMethodCaller)).toStartWith("[method_caller] command ");
}

function assert_parity_caller_name_for_nested_library_calls_is_the_calling_library_function(): void {
    const nested: Array<[string, () => unknown]> = [...buildFirstNestedLibraryCalls(), ...buildSecondNestedLibraryCalls()];
    spyOn(tmux_lib, "sleep").mockImplementation(waitWithoutSleeping);
    for (const [expected, call] of nested) {
        const err: string = getTmuxFailureLog(call);
        const startsWithExpectedCaller: boolean = err.startsWith(`[${expected}] command `);
        const containsExpectedCaller: boolean = err.includes(`\n[${expected}] command `);
        const hasExpectedCaller: boolean = startsWithExpectedCaller || containsExpectedCaller;
        expect(hasExpectedCaller, expected).toBe(true);
    }
}

function registerCallerNameParityTests(): void {
    installTestHooks();
    registerTmuxTest("parity_caller_name_is_the_named_outer_function", assert_parity_caller_name_is_the_named_outer_function);
    registerTmuxTest("parity_caller_name_is_the_object_method_name", assert_parity_caller_name_is_the_object_method_name);
    registerTmuxTest("parity_caller_name_for_nested_library_calls_is_the_calling_library_function", assert_parity_caller_name_for_nested_library_calls_is_the_calling_library_function);
}

describe("parity", registerCallerNameParityTests);
