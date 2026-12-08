import { describe, expect, spyOn } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { registerTmuxTest } from "./testTmuxLibHelpersA.ts";
import { buildPyLambda, installTestHooks } from "./testTmuxLibHelpersC.ts";

function waitWithoutSleeping(_s: number): void {}

function isInputBoxEmpty(_p: string): boolean {
    return false;
}

function sendKeysReturnsZero(_p: string, _t: string): number {
    return 0;
}

function sendKeysReturnsSeven(_p: string, _t: string): number {
    return 7;
}

function sendEnterReturnsZero(_p: string): number {
    return 0;
}

function sendEnterReturnsThree(_p: string): number {
    return 3;
}

function installSleepAndInputBoxStubs(): void {
    spyOn(tmux_lib, "sleep").mockImplementation(buildPyLambda(1, 1, waitWithoutSleeping));
    spyOn(tmux_lib, "tmux_inputBoxHoldsText").mockImplementation(buildPyLambda(1, 1, isInputBoxEmpty));
}

function installRecordingSendStubs(calls: string[][]): void {
    function collectSendKeysCall(p: string, t: string): number {
        calls.push(["sendKeys", p, t]);
        return 0;
    }
    function collectSendEnterCall(p: string): number {
        calls.push(["sendEnter", p]);
        return 0;
    }
    spyOn(tmux_lib, "tmux_sendKeys").mockImplementation(buildPyLambda(2, 2, collectSendKeysCall));
    spyOn(tmux_lib, "tmux_sendEnter").mockImplementation(buildPyLambda(1, 1, collectSendEnterCall));
}

function assert_tmux_sendAndSubmit_calls_sendKeys_then_sendEnter_with_same_target(): void {
    const calls: string[][] = [];
    installRecordingSendStubs(calls);
    installSleepAndInputBoxStubs();
    tmux_lib.tmux_sendAndSubmit("sess:0.1", "hello");
    expect(calls).toEqual([["sendKeys", "sess:0.1", "hello"], ["sendEnter", "sess:0.1"]]);
}

function assert_tmux_sendAndSubmit_returns_zero_when_both_sends_succeed(): void {
    spyOn(tmux_lib, "tmux_sendKeys").mockImplementation(buildPyLambda(2, 2, sendKeysReturnsZero));
    spyOn(tmux_lib, "tmux_sendEnter").mockImplementation(buildPyLambda(1, 1, sendEnterReturnsZero));
    installSleepAndInputBoxStubs();
    expect(tmux_lib.tmux_sendAndSubmit("p", "x")).toBe(0);
}

function assert_tmux_sendAndSubmit_short_circuits_when_sendKeys_fails(): void {
    const enter_calls: string[] = [];
    function collectSendEnterCall(p: string): number {
        enter_calls.push(p);
        return 0;
    }
    spyOn(tmux_lib, "tmux_sendKeys").mockImplementation(buildPyLambda(2, 2, sendKeysReturnsSeven));
    spyOn(tmux_lib, "tmux_sendEnter").mockImplementation(buildPyLambda(1, 1, collectSendEnterCall));
    spyOn(tmux_lib, "sleep").mockImplementation(buildPyLambda(1, 1, waitWithoutSleeping));
    const rc: number = tmux_lib.tmux_sendAndSubmit("p", "x");
    expect(rc).toBe(7);
    expect(enter_calls).toEqual([]);
}

function assert_tmux_sendAndSubmit_returns_sendEnter_rc_when_only_sendEnter_fails(): void {
    spyOn(tmux_lib, "tmux_sendKeys").mockImplementation(buildPyLambda(2, 2, sendKeysReturnsZero));
    spyOn(tmux_lib, "tmux_sendEnter").mockImplementation(buildPyLambda(1, 1, sendEnterReturnsThree));
    installSleepAndInputBoxStubs();
    expect(tmux_lib.tmux_sendAndSubmit("p", "x")).toBe(3);
}

function registerSendAndSubmitTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_sendAndSubmit_calls_sendKeys_then_sendEnter_with_same_target", assert_tmux_sendAndSubmit_calls_sendKeys_then_sendEnter_with_same_target);
    registerTmuxTest("test_tmux_sendAndSubmit_returns_zero_when_both_sends_succeed", assert_tmux_sendAndSubmit_returns_zero_when_both_sends_succeed);
    registerTmuxTest("test_tmux_sendAndSubmit_short_circuits_when_sendKeys_fails", assert_tmux_sendAndSubmit_short_circuits_when_sendKeys_fails);
    registerTmuxTest("test_tmux_sendAndSubmit_returns_sendEnter_rc_when_only_sendEnter_fails", assert_tmux_sendAndSubmit_returns_sendEnter_rc_when_only_sendEnter_fails);
}

describe("tmux_sendAndSubmit", registerSendAndSubmitTests);
