function buildLineBreakPattern(): RegExp {
    return new RegExp("\\r\\n|[\\n\\r\\v\\f\\x1c-\\x1e\\x85\\u2028\\u2029]");
}

// Every char c where Python c.isspace() is True.
function buildPythonWhitespaceClass(): string {
    return "\\t-\\r\\x1c-\\x20\\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000";
}

function buildPythonStripPattern(): RegExp {
    const pythonWhitespaceClass: string = buildPythonWhitespaceClass();
    return new RegExp(`^[${pythonWhitespaceClass}]+|[${pythonWhitespaceClass}]+$`, "g");
}

// Stand-in for str.strip().
export function trimPythonWhitespace(text: string): string {
    return text.replace(buildPythonStripPattern(), "");
}

// Stand-in for str.splitlines().
export function splitPythonLines(text: string): string[] {
    const lines: string[] = text.split(buildLineBreakPattern());
    if (lines[lines.length - 1] === "")
        lines.pop();
    return lines;
}
