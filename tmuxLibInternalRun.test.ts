import { expect, test } from "bun:test";
import { IndexError } from "./tmuxLibInternalErrors.ts";
import { executeRun, type RunResult } from "./tmuxLibInternalRun.ts";

function assert_executeRun_returns_the_exit_code_and_text_streams(): void {
    const result: RunResult = executeRun(["sh", "-c", "echo out; exit 3"], { capture_output: true, text: true }) as RunResult;
    expect(result).toEqual({ returncode: 3, stdout: "out\n", stderr: "" });
}

function executeRunWithEmptyArgv(): unknown {
    return executeRun([], { capture_output: true });
}

function assert_executeRun_throws_IndexError_for_empty_argv(): void {
    expect(executeRunWithEmptyArgv).toThrow(IndexError);
}

test("executeRun_returns_the_exit_code_and_text_streams", assert_executeRun_returns_the_exit_code_and_text_streams);
test("executeRun_throws_IndexError_for_empty_argv", assert_executeRun_throws_IndexError_for_empty_argv);
