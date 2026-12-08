import { afterEach, beforeEach, mock, spyOn } from "bun:test";
import { format } from "node:util";
import { tmux_lib } from "../tmuxLib.ts";
import { tmux_lib_internal } from "../tmuxLibInternal.ts";

class CaptureState {
    private static instance: CaptureState | undefined = undefined;
    public capturedOut: string = "";
    public capturedErr: string = "";
    public readonly teardowns: Array<() => void> = [];

    private constructor() {}

    public static getInstance(): CaptureState {
        if (CaptureState.instance === undefined) {
            CaptureState.instance = new CaptureState();
        }
        return CaptureState.instance;
    }
}

function getChunkText(chunk: unknown): string {
    return typeof chunk === "string" ? chunk : Buffer.from(chunk as Uint8Array).toString();
}

function appendChunkToCapturedOut(chunk: unknown): boolean {
    CaptureState.getInstance().capturedOut += getChunkText(chunk);
    return true;
}

function appendChunkToCapturedErr(chunk: unknown): boolean {
    CaptureState.getInstance().capturedErr += getChunkText(chunk);
    return true;
}

function appendLogToCapturedOut(...args: unknown[]): void {
    CaptureState.getInstance().capturedOut += format(...args) + "\n";
}

function appendErrorToCapturedErr(...args: unknown[]): void {
    CaptureState.getInstance().capturedErr += format(...args) + "\n";
}

// Stands in for pytest default capture: nothing reaches the real stdout/stderr during a test.
function initCapture(): void {
    const state: CaptureState = CaptureState.getInstance();
    state.capturedOut = "";
    state.capturedErr = "";
    spyOn(process.stdout, "write").mockImplementation(appendChunkToCapturedOut);
    spyOn(process.stderr, "write").mockImplementation(appendChunkToCapturedErr);
    spyOn(console, "log").mockImplementation(appendLogToCapturedOut);
    spyOn(console, "error").mockImplementation(appendErrorToCapturedErr);
}

// Stands in for pytest capsys/capfd: reads the capture that every test already has.
export function getCaptureStreams(): { out: () => string; err: () => string } {
    const state: CaptureState = CaptureState.getInstance();
    return { out: (): string => state.capturedOut, err: (): string => state.capturedErr };
}

// Stands in for the code after `yield` in a pytest fixture.
export function addTeardown(teardown: () => void): void {
    CaptureState.getInstance().teardowns.push(teardown);
}

// Python: subprocess.run(["tmux", "kill-session", "-t", name], capture_output=True, check=False)
export function stopRealSession(name: string): void {
    tmux_lib_internal.run(["tmux", "kill-session", "-t", name], { capture_output: true, check: false });
}

// Python: subprocess.run(["tmux", "kill-session", "-t", name], stdout=DEVNULL, stderr=DEVNULL)
export function stopSessionQuietly(name: string): void {
    tmux_lib_internal.run(["tmux", "kill-session", "-t", name], { stdout: "DEVNULL", stderr: "DEVNULL" });
}

// Teardown runs after the test's mocks are restored, still under capture, in reverse setup order.
function executeTeardowns(): void {
    mock.restore();
    initCapture();
    const teardowns: Array<() => void> = CaptureState.getInstance().teardowns;
    while (teardowns.length > 0) {
        teardowns.pop()!();
    }
    mock.restore();
}

export function installTestHooks(): void {
    beforeEach(initCapture);
    afterEach(executeTeardowns);
}

// Stands in for a Python lambda/def with a fixed parameter list: a wrong argument count raises TypeError.
export function buildPyLambda<F extends (...args: never[]) => unknown>(min: number, max: number, fn: F): F {
    return ((...args: unknown[]): unknown => {
        const isTooFew: boolean = args.length < min;
        const isTooMany: boolean = args.length > max;
        const hasBadCount: boolean = isTooFew || isTooMany;
        if (hasBadCount) {
            throw new TypeError(`takes ${min} to ${max} positional arguments but ${args.length} were given`);
        }
        return (fn as unknown as (...a: unknown[]) => unknown)(...args);
    }) as unknown as F;
}

export function getTrustYesScreen(): string {
    return "Do you trust the files in this folder?\n❯ 1. Yes\n  2. No, exit";
}

export function collectSentKeys(): string[] {
    const keys: string[] = [];
    function collectSendKeys(pane: string, text: string): number {
        keys.push(`${pane}:${text}`);
        return 0;
    }
    function collectSendEnter(pane: string): number {
        keys.push(`${pane}:Enter`);
        return 0;
    }
    spyOn(tmux_lib, "tmux_sendKeys").mockImplementation(buildPyLambda(2, 2, collectSendKeys));
    spyOn(tmux_lib, "tmux_sendEnter").mockImplementation(buildPyLambda(1, 1, collectSendEnter));
    return keys;
}
