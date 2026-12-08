import { describe, expect } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { tmux_lib_internal } from "../tmuxLibInternal.ts";
import { setStubRun, registerTmuxTest } from "./testTmuxLibHelpersA.ts";
import { getCaptureStreams, buildPyLambda, installTestHooks } from "./testTmuxLibHelpersC.ts";

// The top-level scenario that proved the "<module>" caller name is disabled: top-level code is not allowed in this file.
// function assert_parity_caller_name_is_module_for_top_level_code(): void {
//     expect(moduleLevelFailureLog).toStartWith("[<module>] command ");
// }
// const moduleLevelRun: typeof tmux_lib.run = tmux_lib.run;
// const moduleLevelStderrWrite: typeof tmux_lib.stderrWrite = tmux_lib.stderrWrite;
// let moduleLevelFailureLog: string = "";
// tmux_lib.run = buildFakeRun(1, "", "boom");
// tmux_lib.stderrWrite = (text: string): void => {
//     moduleLevelFailureLog += text;
// };
// tmux_lib.tmux_sendKeys("x", "y");
// tmux_lib.run = moduleLevelRun;
// tmux_lib.stderrWrite = moduleLevelStderrWrite;

function joinTwoStrings(p: string, t: string): string {
    return p + t;
}

function executeLambdaWithOneArgument(lambda: (p: string, t: string) => string): string {
    return (lambda as unknown as (p: string) => string)("a");
}

function executeLambdaWithThreeArguments(lambda: (p: string, t: string) => string): string {
    return (lambda as unknown as (...a: string[]) => string)("a", "b", "c");
}

function assert_parity_strip_uses_the_Python_isspace_set(): void {
    expect(tmux_lib_internal.strip("\x1c\x1d\x1e\x1f\x85\u{a0}\u{3000} x \t\n\r\v\f\u{2028}\u{2029}\u{202f}\u{205f}")).toBe("x");
    expect(tmux_lib_internal.strip("\u{feff}x\u{feff}")).toBe("\u{feff}x\u{feff}");
    expect(tmux_lib_internal.strip("\u{200b}x")).toBe("\u{200b}x");
    expect(tmux_lib_internal.strip(" \n ")).toBe("");
}

function assert_parity_inputBoxHoldsText_strips_with_the_Python_whitespace_set(): void {
    setStubRun(0, "\x1f❯\x1f hello\n");
    expect(tmux_lib.tmux_inputBoxHoldsText("%1")).toBe(true);
    setStubRun(0, "\u{276f}\x1f\u{a0}\n");
    expect(tmux_lib.tmux_inputBoxHoldsText("%1")).toBe(false);
}

function assert_parity_pyRepr_matches_Python_repr_for_strings(): void {
    expect(tmux_lib._pyRepr("abc")).toBe("'abc'");
    expect(tmux_lib._pyRepr("it's")).toBe('"it\'s"');
    expect(tmux_lib._pyRepr("it's \"q\"")).toBe("'it\\'s \"q\"'");
    expect(tmux_lib._pyRepr("a\\b\nc\rd\te")).toBe("'a\\\\b\\nc\\rd\\te'");
    expect(tmux_lib._pyRepr("\x00\x1b\x7f")).toBe("'\\x00\\x1b\\x7f'");
    expect(tmux_lib._pyRepr("\x85\u{a0}\u{200b}\u{2028}")).toBe("'\\x85\\xa0\\u200b\\u2028'");
    expect(tmux_lib._pyRepr("\u{e9}\u{4e2d}\u{1f600}")).toBe("'\u{e9}\u{4e2d}\u{1f600}'");
    expect(tmux_lib._pyRepr("\u{e0001}")).toBe("'\\U000e0001'");
}

function assert_parity_requireVersion_reads_non_ASCII_decimal_digits_like_Python_int(): void {
    setStubRun(0, "tmux \u{663}.\u{661}\n");
    expect(tmux_lib.tmux_requireVersion("3.1")).toBe(0);
    expect(tmux_lib.tmux_requireVersion("3.2")).toBe(1);
    expect(tmux_lib._pyInt("\u{663}\u{661}")).toBe(31n);
}

function assert_parity_default_capture_collects_direct_writes_like_capsys(): void {
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    process.stdout.write("w-out;");
    process.stderr.write("w-err;");
    console.log("c-out", 1);
    console.error("c-err", 2);
    tmux_lib.stdoutWrite("s-out;");
    tmux_lib.stderrWrite("s-err;");
    expect(streams.out()).toBe("w-out;c-out 1\ns-out;");
    expect(streams.err()).toBe("w-err;c-err 2\ns-err;");
}

function assert_parity_fixed_arity_fake_raises_TypeError_on_a_wrong_argument_count(): void {
    const lambda_p_t = buildPyLambda(2, 2, joinTwoStrings);
    expect(lambda_p_t("a", "b")).toBe("ab");
    expect(executeLambdaWithOneArgument.bind(null, lambda_p_t)).toThrow(TypeError);
    expect(executeLambdaWithThreeArguments.bind(null, lambda_p_t)).toThrow(TypeError);
}

function registerParityTests(): void {
    installTestHooks();
    registerTmuxTest("parity_strip_uses_the_Python_isspace_set", assert_parity_strip_uses_the_Python_isspace_set);
    registerTmuxTest("parity_inputBoxHoldsText_strips_with_the_Python_whitespace_set", assert_parity_inputBoxHoldsText_strips_with_the_Python_whitespace_set);
    registerTmuxTest("parity_pyRepr_matches_Python_repr_for_strings", assert_parity_pyRepr_matches_Python_repr_for_strings);
    registerTmuxTest("parity_requireVersion_reads_non_ASCII_decimal_digits_like_Python_int", assert_parity_requireVersion_reads_non_ASCII_decimal_digits_like_Python_int);
    registerTmuxTest("parity_default_capture_collects_direct_writes_like_capsys", assert_parity_default_capture_collects_direct_writes_like_capsys);
    registerTmuxTest("parity_fixed_arity_fake_raises_TypeError_on_a_wrong_argument_count", assert_parity_fixed_arity_fake_raises_TypeError_on_a_wrong_argument_count);
}

describe("parity", registerParityTests);
