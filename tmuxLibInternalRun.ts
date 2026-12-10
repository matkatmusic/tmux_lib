import { constants } from "node:os";
import { decodeText, validateArgv } from "./tmuxLibInternalDecode.ts";
import { CalledProcessError, IndexError, buildOsError, getOsErrorText } from "./tmuxLibInternalErrors.ts";

// Keyword args of Python subprocess.run that the call sites pass.
export interface BytesRunOptions { capture_output?: true; check?: boolean; stdout?: "DEVNULL"; stderr?: "DEVNULL" }
export interface TextRunOptions { capture_output: true; text: true; check?: boolean }
export interface RunResult { returncode: number; stdout: string; stderr: string }
export interface BytesRunResult { returncode: number; stdout: Uint8Array | null; stderr: Uint8Array | null }
export interface RunFn {
    (argv: string[], options: BytesRunOptions): BytesRunResult;
    (argv: string[], options: TextRunOptions): RunResult;
}

// execvp tries the program itself if it has a slash, else each PATH dir plus it.
function listExecCandidates(program: string): string[] {
    const hasSlash: boolean = program.includes("/");
    if (hasSlash)
        return [program];
    const candidates: string[] = [];
    for (const dir of (process.env.PATH ?? "/bin:/usr/bin").split(":")) {
        const needsSlash: boolean = dir !== "" && !dir.endsWith("/");
        candidates.push(needsSlash ? `${dir}/${program}` : dir + program);
    }
    return candidates;
}

function selectRedirect(stream: "DEVNULL" | undefined, options: BytesRunOptions | TextRunOptions): "ignore" | "pipe" | "inherit" {
    if (stream === "DEVNULL")
        return "ignore";
    if (options.capture_output)
        return "pipe";
    return "inherit";
}

function spawnCandidate(argv: string[], candidate: string, options: BytesRunOptions | TextRunOptions): Bun.SyncSubprocess {
    const hasSlash: boolean = candidate.includes("/");
    return Bun.spawnSync({
        cmd: [hasSlash ? candidate : `./${candidate}`, ...argv.slice(1)],
        argv0: argv[0],
        stdin: "inherit",
        stdout: selectRedirect((options as BytesRunOptions).stdout, options),
        stderr: selectRedirect((options as BytesRunOptions).stderr, options),
        env: process.env,
    });
}

function readKnownOsErrorCode(error: unknown): string {
    const code: unknown = (error as { code?: unknown }).code;
    const isKnownCode: boolean = typeof code === "string" && code in getOsErrorText();
    if (!isKnownCode)
        throw error;
    return code as string;
}

// Python reports the first error that is not "missing", else the last error.
function selectOsErrorCode(codes: string[]): string {
    for (const code of codes) {
        const isMissing: boolean = code === "ENOENT" || code === "ENOTDIR";
        if (!isMissing)
            return code;
    }
    return codes[codes.length - 1] ?? "ENOENT";
}

function spawnFirstFoundProgram(argv: string[], options: BytesRunOptions | TextRunOptions): Bun.SyncSubprocess {
    const codes: string[] = [];
    for (const candidate of listExecCandidates(argv[0]!)) {
        if (candidate === "")
            continue;
        try {
            return spawnCandidate(argv, candidate, options);
        }
        catch (e: unknown) {
            codes.push(readKnownOsErrorCode(e));
        }
    }
    throw buildOsError(selectOsErrorCode(codes), argv[0]!);
}

function computeReturncode(proc: Bun.SyncSubprocess): number {
    return proc.exitCode ?? -(constants.signals[proc.signalCode as keyof typeof constants.signals] as number);
}

function collectStream(bytes: Uint8Array | undefined, options: BytesRunOptions | TextRunOptions): string | Uint8Array | null {
    if (bytes === undefined)
        return null;
    return "text" in options ? decodeText(bytes) : bytes;
}

// Stand-in for subprocess.run(argv, **options).
export function executeRun(argv: string[], options: BytesRunOptions | TextRunOptions): BytesRunResult | RunResult {
    if (argv.length === 0)
        throw new IndexError("list index out of range");
    validateArgv(argv);
    const proc: Bun.SyncSubprocess = spawnFirstFoundProgram(argv, options);
    const returncode: number = computeReturncode(proc);
    const stdout: string | Uint8Array | null = collectStream(proc.stdout, options);
    const stderr: string | Uint8Array | null = collectStream(proc.stderr, options);
    const failedWithCheck: boolean = options.check === true && returncode !== 0;
    if (failedWithCheck)
        throw new CalledProcessError(returncode, argv, stdout, stderr);
    return { returncode, stdout, stderr } as BytesRunResult | RunResult;
}
