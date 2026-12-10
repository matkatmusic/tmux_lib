import { describe, expect, test } from "bun:test";
import { tmux_lib } from "./tmuxLib.ts";
import { getTmuxLibPy } from "./tmuxLibPy.ts";

function getInnerFunctionCallerName(): string {
    const name: string = tmux_lib.callerName();
    return name;
}

function getOuterFunctionName(): string {
    const name: string = getInnerFunctionCallerName();
    return name;
}

function assert_pyInt_parses_ascii_and_unicode_decimal_digits(): void {
    expect(getTmuxLibPy()._pyInt("42")).toBe(42n);
    expect(getTmuxLibPy()._pyInt("٣٤")).toBe(34n);
}

function assert_pyRepr_picks_the_quote_the_way_Python_does(): void {
    expect(getTmuxLibPy()._pyRepr("a'b")).toBe(`"a'b"`);
    expect(getTmuxLibPy()._pyRepr("a\nb")).toBe("'a\\nb'");
}

function assert_callerName_names_the_function_that_called_the_caller(): void {
    expect(getOuterFunctionName()).toBe("getOuterFunctionName");
}

function assert_tmux_lib_exposes_every_tmux_lib_py_member(): void {
    expect(tmux_lib._pyInt).toBe(getTmuxLibPy()._pyInt);
    expect(tmux_lib.callerName).toBe(getTmuxLibPy().callerName);
}

function registerPyTests(): void {
    test("_pyInt_parses_ascii_and_unicode_decimal_digits", assert_pyInt_parses_ascii_and_unicode_decimal_digits);
    test("_pyRepr_picks_the_quote_the_way_Python_does", assert_pyRepr_picks_the_quote_the_way_Python_does);
    test("callerName_names_the_function_that_called_the_caller", assert_callerName_names_the_function_that_called_the_caller);
    test("tmux_lib_exposes_every_tmux_lib_py_member", assert_tmux_lib_exposes_every_tmux_lib_py_member);
}

describe("tmuxLibPy", registerPyTests);
