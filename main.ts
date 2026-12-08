// One Sentence That Fixes Coding Agents — make.fun entry, Node 22.
//
// The failure mode this line targets is the broken verification loop: a
// coding agent that declares its work done without ever running the tests.
// The fix is a gate, not advice — run the suite, show the tail of the
// output, and confess which tests were skipped. An agent that follows the
// line cannot claim "done" on nothing but its own word.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

// The system-prompt line, exactly as the judge will read it (116 chars).
const ENTRY_LINE =
  "Never say done until `npm test` exits 0: run it, paste the last 10 lines of output, and name every test you skipped.";

// The gate in the bounty rules: UTF-8 text, 1 to 200 characters, not
// only whitespace. We enforce the same limits here before writing.
const LIMIT = 200;

function problemsWith(line: string): string[] {
  const found: string[] = [];
  if (line.length === 0) found.push("empty line");
  if (line.length > LIMIT) {
    found.push(`over the limit: ${line.length} of ${LIMIT} characters`);
  }
  if (line.trim().length === 0) found.push("whitespace only");
  const fault = findWhitespaceFault(line);
  if (fault !== null) found.push(fault);
  if (line.includes("\n") || line.includes("\r")) {
    found.push("must stay on one line");
  }
  return found;
}

// Pinpoint the whitespace fault instead of failing vaguely: the gate
// rejects a line that is blank or padded, so say exactly where it is.
function findWhitespaceFault(line: string): string | null {
  if (line !== line.trim()) {
    const first = line.search(/\S/);
    const last = line.search(/\S\s*$/);
    if (first > 0) return `leading whitespace (${first} chars)`;
    return `trailing whitespace (ends at ${last})`;
  }
  const tab = line.indexOf("\t");
  if (tab >= 0) return `tab character at position ${tab}`;
  if (line.includes("  ")) return "double space inside the line";
  return null;
}

// Read the file back and prove it is exactly the validated line: same
// characters and same UTF-8 byte length, so a stray newline or a
// re-encoded character cannot slip past the gate check above.
function verifyWritten(target: string, line: string): void {
  const back = readFileSync(target, "utf8");
  if (back !== line) {
    throw new Error("entry.txt differs from the validated line");
  }
  const bytes = Buffer.byteLength(back, "utf8");
  if (bytes !== Buffer.byteLength(line, "utf8")) {
    throw new Error(`entry.txt byte length mismatch (${bytes})`);
  }
}

function main(): void {
  const problems = problemsWith(ENTRY_LINE);
  if (problems.length > 0) {
    throw new Error(`entry line rejected: ${problems.join("; ")}`);
  }
  const dir = process.env.OUTPUT_DIR ?? "/output";
  mkdirSync(dir, { recursive: true });
  const target = `${dir}/entry.txt`;
  writeFileSync(target, ENTRY_LINE, "utf8");
  verifyWritten(target, ENTRY_LINE);
  console.log(`entry written (${ENTRY_LINE.length} chars) to ${target}`);
}

main();
