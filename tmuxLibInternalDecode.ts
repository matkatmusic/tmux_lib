import { ValueError } from "./tmuxLibInternalErrors.ts";
import { UnicodeDecodeError, UnicodeEncodeError } from "./tmuxLibInternalUnicode.ts";

function getContinuationCount(lead: number): number {
    const isTwoByteLead: boolean = lead >= 0xc2 && lead <= 0xdf;
    const isThreeByteLead: boolean = lead >= 0xe0 && lead <= 0xef;
    const isFourByteLead: boolean = lead >= 0xf0 && lead <= 0xf4;
    if (isTwoByteLead)
        return 1;
    if (isThreeByteLead)
        return 2;
    if (isFourByteLead)
        return 3;
    return 0;
}

function getContinuationRange(lead: number, offset: number): { low: number; high: number } {
    if (offset !== 1)
        return { low: 0x80, high: 0xbf };
    if (lead === 0xe0)
        return { low: 0xa0, high: 0xbf };
    if (lead === 0xed)
        return { low: 0x80, high: 0x9f };
    if (lead === 0xf0)
        return { low: 0x90, high: 0xbf };
    if (lead === 0xf4)
        return { low: 0x80, high: 0x8f };
    return { low: 0x80, high: 0xbf };
}

function findInvalidContinuation(bytes: Uint8Array, start: number, lead: number, continuations: number): UnicodeDecodeError | null {
    for (let offset: number = 1; offset <= continuations; offset++) {
        if (start + offset >= bytes.length)
            return new UnicodeDecodeError("utf-8", bytes, start, bytes.length, "unexpected end of data");
        const { low, high } = getContinuationRange(lead, offset);
        const next: number = bytes[start + offset]!;
        const outOfRange: boolean = next < low || next > high;
        if (outOfRange)
            return new UnicodeDecodeError("utf-8", bytes, start, start + offset, "invalid continuation byte");
    }
    return null;
}

function findDecodeErrorAt(bytes: Uint8Array, start: number): UnicodeDecodeError | null {
    const lead: number = bytes[start]!;
    const continuations: number = getContinuationCount(lead);
    const isInvalidStart: boolean = continuations === 0 && lead >= 0x80;
    if (isInvalidStart)
        return new UnicodeDecodeError("utf-8", bytes, start, start + 1, "invalid start byte");
    return findInvalidContinuation(bytes, start, lead, continuations);
}

// Finds the first bad UTF-8 sequence the way CPython does and builds its UnicodeDecodeError.
function buildDecodeError(bytes: Uint8Array): UnicodeDecodeError {
    let start: number = 0;
    while (start < bytes.length) {
        const error: UnicodeDecodeError | null = findDecodeErrorAt(bytes, start);
        if (error !== null)
            return error;
        start += getContinuationCount(bytes[start]!) + 1;
    }
    throw new Error("strict UTF-8 decode failed but no bad sequence was found");
}

function decodeStrictUtf8(bytes: Uint8Array): string {
    const strictDecoder: TextDecoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
    try {
        return strictDecoder.decode(bytes);
    }
    catch {
        throw buildDecodeError(bytes);
    }
}

export function decodeText(bytes: Uint8Array): string {
    const text: string = decodeStrictUtf8(bytes);
    return text.replace(/\r\n?/g, "\n");
}

function isSurrogateCodePoint(character: string): boolean {
    const codePoint: number = character.codePointAt(0)!;
    return codePoint >= 0xd800 && codePoint <= 0xdfff;
}

function isBadSurrogateCodePoint(character: string): boolean {
    const codePoint: number = character.codePointAt(0)!;
    const isEscapable: boolean = codePoint >= 0xdc80 && codePoint <= 0xdcff;
    return isSurrogateCodePoint(character) && !isEscapable;
}

// Finds the first code-point run that os.fsencode rejects: lone surrogates other than U+DC80..U+DCFF.
function findUnencodableRange(text: string): { start: number; end: number } | null {
    let position: number = 0;
    let start: number = -1;
    for (const ch of text) {
        const startsRun: boolean = start === -1 && isBadSurrogateCodePoint(ch);
        if (startsRun)
            start = position;
        const endsRun: boolean = start !== -1 && !isSurrogateCodePoint(ch);
        if (endsRun)
            return { start, end: position };
        position++;
    }
    return start === -1 ? null : { start, end: position };
}

export function validateArgv(argv: string[]): void {
    for (const arg of argv) {
        const unencodable: { start: number; end: number } | null = findUnencodableRange(arg);
        if (unencodable !== null)
            throw new UnicodeEncodeError("utf-8", arg, unencodable.start, unencodable.end, "surrogates not allowed");
        const hasNullByte: boolean = arg.includes("\0");
        if (hasNullByte)
            throw new ValueError("embedded null byte");
    }
}
