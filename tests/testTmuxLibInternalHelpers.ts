import { spyOn } from "bun:test";
import { chmodSync, mkdirSync, writeFileSync } from "node:fs";
import { tmux_lib_internal, type RunResult } from "../tmuxLibInternal.ts";
import { wrapFakeRun } from "./testTmuxLibHelpersA.ts";

export type OsError = InstanceType<typeof tmux_lib_internal.OSError>;
export type EncodeError = InstanceType<typeof tmux_lib_internal.UnicodeEncodeError>;
export type DecodeError = InstanceType<typeof tmux_lib_internal.UnicodeDecodeError>;

export function setInternalRunStub(rc: number, stdout: string = "", stderr: string = "", calls: string[][] = []): void {
    function pushCallAndBuildResult(argv: string[]): RunResult {
        calls.push(argv);
        return { returncode: rc, stdout: stdout, stderr: stderr };
    }
    spyOn(tmux_lib_internal, "run").mockImplementation(wrapFakeRun(pushCallAndBuildResult));
}

export function setInternalRunThrow(error: Error): void {
    function triggerError(): never {
        throw error;
    }
    spyOn(tmux_lib_internal, "run").mockImplementation(triggerError);
}

export function collectRunError(argv: string[], text: boolean = false): Error {
    try {
        if (text)
            tmux_lib_internal.run(argv, { capture_output: true, text: true });
        else
            tmux_lib_internal.run(argv, { capture_output: true });
    }
    catch (e: unknown) {
        return e as Error;
    }
    throw new Error("run did not throw");
}

export function createProgram(dir: string, name: string, mode: number): string {
    mkdirSync(dir, { recursive: true });
    const path: string = `${dir}/${name}`;
    writeFileSync(path, "#!/bin/sh\necho ran\n");
    chmodSync(path, mode);
    return path;
}
