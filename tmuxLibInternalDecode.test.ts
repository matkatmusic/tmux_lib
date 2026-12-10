import { expect, test } from "bun:test";
import { decodeText, validateArgv } from "./tmuxLibInternalDecode.ts";
import { ValueError } from "./tmuxLibInternalErrors.ts";
import { UnicodeDecodeError, UnicodeEncodeError } from "./tmuxLibInternalUnicode.ts";

function assert_decodeText_converts_carriage_returns_to_newlines(): void {
    expect(decodeText(new TextEncoder().encode("a\r\nb\rc"))).toBe("a\nb\nc");
}

function decodeInvalidUtf8Byte(): string {
    return decodeText(new Uint8Array([0xff]));
}

function assert_decodeText_throws_UnicodeDecodeError_for_invalid_utf8(): void {
    expect(decodeInvalidUtf8Byte).toThrow(UnicodeDecodeError);
}

function validateArgvWithLoneSurrogate(): void {
    validateArgv(["\ud800"]);
}

function validateArgvWithNullByte(): void {
    validateArgv(["a\0b"]);
}

function validateArgvWithPlainStrings(): void {
    validateArgv(["ok", "fine"]);
}

function assert_validateArgv_throws_for_a_lone_surrogate_and_for_a_null_byte(): void {
    expect(validateArgvWithLoneSurrogate).toThrow(UnicodeEncodeError);
    expect(validateArgvWithNullByte).toThrow(ValueError);
    expect(validateArgvWithPlainStrings).not.toThrow();
}

test("decodeText_converts_carriage_returns_to_newlines", assert_decodeText_converts_carriage_returns_to_newlines);
test("decodeText_throws_UnicodeDecodeError_for_invalid_utf8", assert_decodeText_throws_UnicodeDecodeError_for_invalid_utf8);
test("validateArgv_throws_for_a_lone_surrogate_and_for_a_null_byte", assert_validateArgv_throws_for_a_lone_surrogate_and_for_a_null_byte);
