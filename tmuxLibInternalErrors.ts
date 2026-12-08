import { constants } from "node:os";

export function getOsErrorText(): Record<string, string> {
    return {
        ENOENT: "No such file or directory",
        EACCES: "Permission denied",
        ENOTDIR: "Not a directory",
        ENOEXEC: "Exec format error",
    };
}

export class OSError extends Error {
    public override name: string = "OSError";
    public errno: number | null;
    public strerror: string | null;
    public filename: string | null;

    public constructor(messageOrErrno: string | number, strerror: string | null = null, filename: string | null = null) {
        let message: string = String(messageOrErrno);
        if (typeof messageOrErrno === "number") {
            message = `[Errno ${messageOrErrno}] ${strerror}`;
            if (filename !== null)
                message += `: ${formatPyStr(filename)}`;
        }
        super(message);
        this.errno = typeof messageOrErrno === "number" ? messageOrErrno : null;
        this.strerror = strerror;
        this.filename = filename;
    }
}
export class FileNotFoundError extends OSError {
    public override name: string = "FileNotFoundError";
}
export class PermissionError extends OSError {
    public override name: string = "PermissionError";
}
export class NotADirectoryError extends OSError {
    public override name: string = "NotADirectoryError";
}
export class LookupError extends Error {
    public override name: string = "LookupError";
}
export class IndexError extends LookupError {
    public override name: string = "IndexError";
}
export class ValueError extends Error {
    public override name: string = "ValueError";
}

export function buildOsError(code: string, filename: string): OSError {
    const errno: number = constants.errno[code as keyof typeof constants.errno];
    const strerror: string = getOsErrorText()[code]!;
    if (code === "ENOENT")
        return new FileNotFoundError(errno, strerror, filename);
    if (code === "EACCES")
        return new PermissionError(errno, strerror, filename);
    if (code === "ENOTDIR")
        return new NotADirectoryError(errno, strerror, filename);
    return new OSError(errno, strerror, filename);
}

function formatControlChar(ch: string): string {
    switch (ch) {
        case "\n":
            return "\\n";
        case "\r":
            return "\\r";
        case "\t":
            return "\\t";
        default:
            return "\\x" + ch.codePointAt(0)!.toString(16).padStart(2, "0");
    }
}

function formatPyChar(ch: string, quote: string): string {
    const codePoint: number = ch.codePointAt(0)!;
    const isControl: boolean = codePoint < 0x20 || codePoint === 0x7f;
    if (ch === quote)
        return "\\" + ch;
    if (ch === "\\")
        return "\\" + ch;
    if (isControl)
        return formatControlChar(ch);
    return ch;
}

// ponytail: simple str repr, ASCII escapes only. The full one, tmux_lib._pyRepr, would make an import cycle.
export function formatPyStr(text: string): string {
    const quote: string = text.includes("'") && !text.includes('"') ? '"' : "'";
    let repr: string = "";
    for (const ch of text) {
        repr += formatPyChar(ch, quote);
    }
    return quote + repr + quote;
}

export class SubprocessError extends Error {
    public override name: string = "SubprocessError";
}

// Stand-in for subprocess.CalledProcessError.
export class CalledProcessError extends SubprocessError {
    public override name: string = "CalledProcessError";
    public returncode: number;
    public cmd: string[];
    public stdout: string | Uint8Array | null;
    public stderr: string | Uint8Array | null;

    public constructor(returncode: number, cmd: string[], stdout: string | Uint8Array | null, stderr: string | Uint8Array | null) {
        const quotedArgs: string[] = [];
        for (const arg of cmd) {
            quotedArgs.push(formatPyStr(arg));
        }
        super(`Command '[${quotedArgs.join(", ")}]' returned non-zero exit status ${returncode}.`);
        this.returncode = returncode;
        this.cmd = cmd;
        this.stdout = stdout;
        this.stderr = stderr;
    }

    public get output(): string | Uint8Array | null {
        return this.stdout;
    }

    public set output(value: string | Uint8Array | null) {
        this.stdout = value;
    }
}
