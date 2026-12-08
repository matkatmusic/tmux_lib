import { expect } from "bun:test";
import { tmux_lib } from "./tmuxLib.ts";
import { tmux_lib_internal, type RunResult } from "./tmuxLibInternal.ts";
import { setStubRun, test } from "./tests/testTmuxLibHelpersA.ts";
import { getCaptureStreams, installTestHooks } from "./tests/testTmuxLibHelpersC.ts";

type CalledProcessErrorInstance = InstanceType<typeof tmux_lib_internal.CalledProcessError>;

class TmuxLibTestConstants {
    private static instance: TmuxLibTestConstants | undefined = undefined;

    public readonly textRun: { capture_output: true; text: true; check: false } = { capture_output: true, text: true, check: false };
    public readonly checkedTextRun: { capture_output: true; text: true; check: true } = { capture_output: true, text: true, check: true };
    public readonly decodePrefix: string = "'utf-8' codec can't decode ";

    // Python 3.14 outputs for bytes.decode("utf-8"): [bytes, message after the prefix].
    public readonly decodeCases: Array<[number[], string]> = [
        [[0x61, 0x62, 0xff], "byte 0xff in position 2: invalid start byte"],
        [[0xc3], "byte 0xc3 in position 0: unexpected end of data"],
        [[0x61, 0xe2, 0x82], "bytes in position 1-2: unexpected end of data"],
        [[0xf0, 0x9f, 0x98], "bytes in position 0-2: unexpected end of data"],
        [[0xe2, 0x28, 0xa1], "byte 0xe2 in position 0: invalid continuation byte"],
        [[0xc0, 0xaf], "byte 0xc0 in position 0: invalid start byte"],
        [[0xed, 0xa0, 0x80], "byte 0xed in position 0: invalid continuation byte"],
        [[0xf4, 0x90, 0x80, 0x80], "byte 0xf4 in position 0: invalid continuation byte"],
        [[0xe0, 0x80, 0x80], "byte 0xe0 in position 0: invalid continuation byte"],
        [[0xf0, 0x80], "byte 0xf0 in position 0: invalid continuation byte"],
        [[0x80], "byte 0x80 in position 0: invalid start byte"],
        [[0xe2, 0x82, 0x28], "bytes in position 0-1: invalid continuation byte"],
        [[0xf0, 0x9f, 0x98, 0x28], "bytes in position 0-2: invalid continuation byte"],
    ];

    private constructor() {}

    public static getInstance(): TmuxLibTestConstants {
        if (TmuxLibTestConstants.instance === undefined) {
            TmuxLibTestConstants.instance = new TmuxLibTestConstants();
        }
        return TmuxLibTestConstants.instance;
    }
}

function convertBytesToPrintfOctal(bytes: number[]): string {
    let escaped: string = "";
    for (const byte of bytes) {
        escaped += "\\" + byte.toString(8).padStart(3, "0");
    }
    return escaped;
}

function buildLimitMessage(count: number): string {
    return `Exceeds the limit (4300 digits) for integer string conversion: value has ${count} digits; use sys.set_int_max_str_digits() to increase the limit`;
}

function parseHugeAsciiDigits(): bigint {
    return tmux_lib._pyInt("9".repeat(4301));
}

function parseHugeUnicodeDigits(): bigint {
    return tmux_lib._pyInt("\u{1d7d7}".repeat(4301));
}

function validateHugeVersion(): number {
    return tmux_lib.tmux_requireVersion("9".repeat(5000) + ".1");
}

function executePrintfOfBytes(bytes: number[]): RunResult {
    return tmux_lib.run(["printf", convertBytesToPrintfOctal(bytes)], TmuxLibTestConstants.getInstance().textRun);
}

function collectCheckedRunError(argv: string[]): CalledProcessErrorInstance {
    try {
        tmux_lib_internal.run(argv, TmuxLibTestConstants.getInstance().checkedTextRun);
    }
    catch (e: unknown) {
        return e as CalledProcessErrorInstance;
    }
    throw new Error("run did not throw");
}

function assert_callerName_names_an_outside_function_that_ends_with_return_of_a_tmux_call(): void {
    setStubRun(1, "", "boom");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    function sendEnterFromOutside(): number {
        return tmux_lib.tmux_sendEnter("%1");
    }
    sendEnterFromOutside();
    expect(streams.err()).toContain("[sendEnterFromOutside] command");
}

function assert_callerName_reports_lambda_for_a_nameless_function(): void {
    setStubRun(1, "", "boom");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    (function (): void {
        tmux_lib.tmux_sendEnter("%1");
    })();
    expect(streams.err()).toContain("[<lambda>] command");
}

function assert_callerName_reports___init___for_a_call_from_a_class_constructor(): void {
    setStubRun(1, "", "boom");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    class D {
        public constructor() {
            tmux_lib.tmux_sendEnter("%1");
        }
    }
    new D();
    expect(streams.err()).toContain("[__init__] command");
}

function assert_pyInt_and_requireVersion_throw_Python_ValueError_over_4300_digits(): void {
    expect(tmux_lib._pyInt("9".repeat(4300))).toBe(10n ** 4300n - 1n);
    expect(parseHugeAsciiDigits).toThrow(buildLimitMessage(4301));
    expect(parseHugeUnicodeDigits).toThrow(buildLimitMessage(4301));
    setStubRun(0, "tmux 3.4\n");
    expect(validateHugeVersion).toThrow(tmux_lib_internal.ValueError);
    expect(validateHugeVersion).toThrow(buildLimitMessage(5000));
}

function assert_decodeText_builds_Python_UnicodeDecodeError_messages(): void {
    const constants: TmuxLibTestConstants = TmuxLibTestConstants.getInstance();
    for (const [bytes, message] of constants.decodeCases) {
        expect(executePrintfOfBytes.bind(null, bytes)).toThrow(constants.decodePrefix + message);
    }
}

function assert_pyRepr_escapes_a_character_Bun_assigns_but_Python_does_not(): void {
    expect(tmux_lib._pyRepr("\u{88f}")).toBe("'\\u088f'");
}

function assert_requireVersion_does_not_read_an_unassigned_Python_digit(): void {
    setStubRun(0, "tmux \u{11de0}.1\n");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    expect(tmux_lib.tmux_requireVersion("3.1")).toBe(1);
    expect(streams.err()).toBe("[tmux] tmux is not installed\n");
}

function assert_run_with_check_true_throws_CalledProcessError_on_nonzero_exit(): void {
    const script: string = "echo out; echo err >&2; exit 3";
    const argv: string[] = ["sh", "-c", script];
    const error: CalledProcessErrorInstance = collectCheckedRunError(argv);
    expect(error).toBeInstanceOf(tmux_lib_internal.CalledProcessError);
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe(`Command '['sh', '-c', '${script}']' returned non-zero exit status 3.`);
    expect([error.returncode, error.cmd, error.stdout, error.stderr]).toEqual([3, argv, "out\n", "err\n"]);
}

function assert_run_with_check_true_returns_the_result_on_zero_exit(): void {
    const result: RunResult = tmux_lib_internal.run(["true"], TmuxLibTestConstants.getInstance().checkedTextRun);
    expect(result.returncode).toBe(0);
}

function main(): void {
    installTestHooks();
    test("callerName_names_an_outside_function_that_ends_with_return_of_a_tmux_call", assert_callerName_names_an_outside_function_that_ends_with_return_of_a_tmux_call);
    test("callerName_reports_lambda_for_a_nameless_function", assert_callerName_reports_lambda_for_a_nameless_function);
    test("callerName_reports___init___for_a_call_from_a_class_constructor", assert_callerName_reports___init___for_a_call_from_a_class_constructor);
    test("pyInt_and_requireVersion_throw_Python_ValueError_over_4300_digits", assert_pyInt_and_requireVersion_throw_Python_ValueError_over_4300_digits);
    test("decodeText_builds_Python_UnicodeDecodeError_messages", assert_decodeText_builds_Python_UnicodeDecodeError_messages);
    test("pyRepr_escapes_a_character_Bun_assigns_but_Python_does_not", assert_pyRepr_escapes_a_character_Bun_assigns_but_Python_does_not);
    test("requireVersion_does_not_read_an_unassigned_Python_digit", assert_requireVersion_does_not_read_an_unassigned_Python_digit);
    test("run_with_check_true_throws_CalledProcessError_on_nonzero_exit", assert_run_with_check_true_throws_CalledProcessError_on_nonzero_exit);
    test("run_with_check_true_returns_the_result_on_zero_exit", assert_run_with_check_true_returns_the_result_on_zero_exit);
}

if (import.meta.main) {
    main();
}
