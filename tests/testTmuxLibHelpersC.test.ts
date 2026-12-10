import { expect, test } from "bun:test";
import { buildPyLambda } from "./testTmuxLibHelpersC.ts";

function addTwoNumbers(a: number, b: number): number {
    return a + b;
}

function getSameNumber(a: number): number {
    return a;
}

function assertArgumentsPassThroughWhenCountFits(): void {
    const add: (a: number, b: number) => number = buildPyLambda(2, 2, addTwoNumbers);
    expect(add(1, 2)).toBe(3);
}

function assertTypeErrorWhenCountIsWrong(): void {
    const one: (a: number) => number = buildPyLambda(1, 1, getSameNumber);
    function executeOneWithoutArguments(): number {
        return (one as unknown as () => number)();
    }
    expect(executeOneWithoutArguments).toThrow(TypeError);
}

test("buildPyLambda_passes_arguments_through_when_the_count_fits", assertArgumentsPassThroughWhenCountFits);

test("buildPyLambda_throws_TypeError_when_the_count_is_wrong", assertTypeErrorWhenCountIsWrong);
