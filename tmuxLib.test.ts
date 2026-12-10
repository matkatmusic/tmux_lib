import { expect } from "bun:test";
import { tmux_lib } from "./tmuxLib.ts";
import { tmux_lib_internal } from "./tmuxLibInternal.ts";
import { setStubRun, registerTmuxTest } from "./tests/testTmuxLibHelpersA.ts";
import { getCaptureStreams, installTestHooks } from "./tests/testTmuxLibHelpersC.ts";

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

function assert_pyRepr_escapes_a_character_Bun_assigns_but_Python_does_not(): void {
    expect(tmux_lib._pyRepr("\u{88f}")).toBe("'\\u088f'");
}

function assert_requireVersion_does_not_read_an_unassigned_Python_digit(): void {
    setStubRun(0, "tmux \u{11de0}.1\n");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    expect(tmux_lib.tmux_requireVersion("3.1")).toBe(1);
    expect(streams.err()).toBe("[tmux] tmux is not installed\n");
}

function main(): void {
    installTestHooks();
    registerTmuxTest("callerName_names_an_outside_function_that_ends_with_return_of_a_tmux_call", assert_callerName_names_an_outside_function_that_ends_with_return_of_a_tmux_call);
    registerTmuxTest("callerName_reports_lambda_for_a_nameless_function", assert_callerName_reports_lambda_for_a_nameless_function);
    registerTmuxTest("callerName_reports___init___for_a_call_from_a_class_constructor", assert_callerName_reports___init___for_a_call_from_a_class_constructor);
    registerTmuxTest("pyInt_and_requireVersion_throw_Python_ValueError_over_4300_digits", assert_pyInt_and_requireVersion_throw_Python_ValueError_over_4300_digits);
    registerTmuxTest("pyRepr_escapes_a_character_Bun_assigns_but_Python_does_not", assert_pyRepr_escapes_a_character_Bun_assigns_but_Python_does_not);
    registerTmuxTest("requireVersion_does_not_read_an_unassigned_Python_digit", assert_requireVersion_does_not_read_an_unassigned_Python_digit);
}

if (import.meta.main) {
    main();
}
