import { expect, test } from "bun:test";
import { tmux_lib_internal } from "./tmuxLibInternal.ts";

function assert_strip_and_splitlines_match_Python_on_unicode_whitespace(): void {
    expect(tmux_lib_internal.strip("  a 　")).toBe("a");
    expect(tmux_lib_internal.splitlines("a\r\nb c\n")).toEqual(["a", "b", "c"]);
}

function main(): void {
    test("strip_and_splitlines_match_Python_on_unicode_whitespace", assert_strip_and_splitlines_match_Python_on_unicode_whitespace);
}

if (import.meta.main) {
    main();
}
