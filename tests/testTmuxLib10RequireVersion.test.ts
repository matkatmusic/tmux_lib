import { describe, expect, spyOn } from "bun:test";
import { tmux_lib } from "../tmuxLib.ts";
import { tmux_lib_internal, type RunResult } from "../tmuxLibInternal.ts";
import { wrapFakeRun, setStubRun, registerTmuxTest } from "./testTmuxLibHelpersA.ts";
import { getCaptureStreams, installTestHooks } from "./testTmuxLibHelpersC.ts";

function triggerTmuxNotFound(): RunResult {
    throw new tmux_lib_internal.FileNotFoundError("tmux");
}

function assert_tmux_requireVersion_returns_1_and_logs_when_tmux_binary_is_missing(): void {
    spyOn(tmux_lib, "run").mockImplementation(wrapFakeRun(triggerTmuxNotFound));
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    const rc: number = tmux_lib.tmux_requireVersion("3.0");
    expect(rc).toBe(1);
    expect(streams.err()).toContain("not installed");
}

function assert_tmux_requireVersion_returns_0_when_installed_version_exactly_matches_required(): void {
    setStubRun(0, "tmux 3.2\n");
    expect(tmux_lib.tmux_requireVersion("3.2")).toBe(0);
}

function assert_tmux_requireVersion_returns_0_when_installed_version_exceeds_required(): void {
    setStubRun(0, "tmux 3.4a\n");
    expect(tmux_lib.tmux_requireVersion("3.2")).toBe(0);
}

function assert_tmux_requireVersion_returns_1_and_logs_when_installed_version_is_below_required(): void {
    setStubRun(0, "tmux 2.9\n");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    const rc: number = tmux_lib.tmux_requireVersion("3.2");
    expect(rc).toBe(1);
    expect(streams.err()).toContain("required");
}

function assert_tmux_requireVersion_returns_1_when_tmux_version_output_is_unparseable(): void {
    setStubRun(0, "garbage\n");
    const streams: { out: () => string; err: () => string } = getCaptureStreams();
    const rc: number = tmux_lib.tmux_requireVersion("3.0");
    expect(rc).toBe(1);
    expect(streams.err()).toContain("not installed");
}

function registerRequireVersionTests(): void {
    installTestHooks();
    registerTmuxTest("test_tmux_requireVersion_returns_1_and_logs_when_tmux_binary_is_missing", assert_tmux_requireVersion_returns_1_and_logs_when_tmux_binary_is_missing);
    registerTmuxTest("test_tmux_requireVersion_returns_0_when_installed_version_exactly_matches_required", assert_tmux_requireVersion_returns_0_when_installed_version_exactly_matches_required);
    registerTmuxTest("test_tmux_requireVersion_returns_0_when_installed_version_exceeds_required", assert_tmux_requireVersion_returns_0_when_installed_version_exceeds_required);
    registerTmuxTest("test_tmux_requireVersion_returns_1_and_logs_when_installed_version_is_below_required", assert_tmux_requireVersion_returns_1_and_logs_when_installed_version_is_below_required);
    registerTmuxTest("test_tmux_requireVersion_returns_1_when_tmux_version_output_is_unparseable", assert_tmux_requireVersion_returns_1_when_tmux_version_output_is_unparseable);
}

describe("tmux_requireVersion", registerRequireVersionTests);
