import { spyOn, test as bunTest } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import type { RunFn, RunResult } from "../tmuxLibInternal.ts";
import { buildPyLambda } from "./testTmuxLibHelpersC.ts";

export function isTmuxInstalled(): boolean {
    return Bun.which("tmux") !== null;
}

export function registerTmuxTest(name: string, body: () => void | Promise<void>, timeoutMs?: number): void {
    const tmuxIsInstalled = isTmuxInstalled();
    if (tmuxIsInstalled) {
        bunTest(name, body, timeoutMs);
    }
    else {
        bunTest.skip(name, body, timeoutMs);
    }
}

export function getLiveTimeoutMs(): number {
    return 60000;
}

export function getReadyGlyph(): string {
    return "❯";
}

// Types a text-mode fake as the overloaded run seam.
export function wrapFakeRun(impl: (argv: string[], options: object) => RunResult): RunFn {
    return impl as unknown as RunFn;
}

// Fakes the tmux_lib.run seam: records each argv in `calls` and returns the canned result.
export function buildFakeRun(
    rc: number,
    stdout: string = "",
    stderr: string = "",
    calls: string[][] | undefined = undefined,
): RunFn {
    function pushCallAndBuildResult(argv: string[]): RunResult {
        if (calls !== undefined) {
            calls.push(argv);
        }
        return { returncode: rc, stdout: stdout, stderr: stderr };
    }
    return wrapFakeRun(buildPyLambda(1, Infinity, pushCallAndBuildResult));
}

export function setStubRun(rc: number, stdout: string = "", stderr: string = "", calls: string[][] | undefined = undefined): void {
    spyOn(tmux_lib, "run").mockImplementation(buildFakeRun(rc, stdout, stderr, calls));
}

// Stands in for Python iter()/next(): throws when exhausted (StopIteration).
export function buildIter<T>(items: T[]): () => T {
    let index: number = 0;
    return (): T => {
        if (index >= items.length) {
            throw new Error("StopIteration");
        }
        const item: T = items[index]!;
        index += 1;
        return item;
    };
}

// Runs the real tmux binary directly, bypassing every tmux_lib seam.
export function executeRealTmux(...args: string[]): RunResult {
    const proc: Bun.SyncSubprocess<"pipe", "pipe"> = Bun.spawnSync(["tmux", ...args], { stdout: "pipe", stderr: "pipe" });
    return { returncode: proc.exitCode ?? -1, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

export function generateUniqueSuffix(): string {
    return `${process.pid}-${process.hrtime.bigint()}`;
}
