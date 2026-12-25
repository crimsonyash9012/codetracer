/**
 * Turns a raw Judge0 result into a verdict for one test case.
 *
 * Judge0 compares output as plain text and mixes compiler warnings into stderr,
 * so both are sorted out here: once for Run, Submit and contest submissions.
 */

import type { Judge0Limits, Judge0Result, SubmissionResult, TestCase } from "@algoarena/shared";
import { submitCode } from "./judge0.js";

const ACCEPTED = { id: 3, description: "Accepted" };
const WRONG_ANSWER = { id: 4, description: "Wrong Answer" };
const COMPILATION_ERROR = 6;

/** Whitespace never decides a verdict; order only does when the problem says so. */
export function outputMatches(actual: string, testCase: TestCase): boolean {
  const { match, expectedOutput, alsoAccepted = [] } = testCase;

  const normalize = (text: string): string => {
    const items = (line: string) => line.split(/\s+/).filter(Boolean);
    if (!match) return items(text).join(" ");
    const rows = text.split("\n").map(items).filter((row) => row.length > 0);
    if (match === "items-any-order") rows.forEach((row) => row.sort());
    return rows.map((row) => row.join(" ")).sort().join("\n");
  };

  const output = normalize(actual);
  return [expectedOutput, ...alsoAccepted].some((expected) => normalize(expected) === output);
}

const DIAGNOSTIC_START = /^(\S+\.(cc|cpp|h|hpp)(:\d+)*[:,]|In file included from|cc1plus:)/;
const DIAGNOSTIC_REST = /^\s*(\d+\s*)?\||^\s+(from|inlined from) /;

/** Separates what the compiler said from what the program itself printed to stderr. */
export function splitStderr(stderr: string | null): { compiler: string | null; program: string | null } {
  const compiler: string[] = [];
  const program: string[] = [];
  let inDiagnostic = false;
  for (const line of (stderr ?? "").split("\n")) {
    inDiagnostic = DIAGNOSTIC_START.test(line) || (inDiagnostic && DIAGNOSTIC_REST.test(line));
    (inDiagnostic ? compiler : program).push(line);
  }
  const join = (lines: string[]) => lines.join("\n").trimEnd() || null;
  return { compiler: join(compiler), program: join(program) };
}

export function toSubmissionResult(raw: Judge0Result, testCase: TestCase, index: number): SubmissionResult {
  const { compiler, program } = splitStderr(raw.stderr);
  const ranToTheEnd = raw.status.id === ACCEPTED.id || raw.status.id === WRONG_ANSWER.id;
  const passed = ranToTheEnd && outputMatches(raw.stdout ?? "", testCase);

  return {
    testCaseIndex: index,
    status: ranToTheEnd ? (passed ? ACCEPTED : WRONG_ANSWER) : raw.status,
    stdout: raw.stdout,
    stderr: program,
    // Errors when compilation failed, otherwise at most warnings.
    compile_output: raw.compile_output ?? compiler,
    time: raw.time,
    memory: raw.memory,
    input: testCase.input,
    expectedOutput: testCase.expectedOutput,
    passed,
  };
}

/** Runs the code on every test case, stopping early only when it does not compile. */
export async function judgeCode(
  sourceCode: string,
  languageId: number,
  testCases: TestCase[],
  limits: Judge0Limits
): Promise<SubmissionResult[]> {
  const results: SubmissionResult[] = [];
  for (const [index, testCase] of testCases.entries()) {
    const raw = await submitCode({
      sourceCode,
      languageId,
      stdin: testCase.input,
      expectedOutput: testCase.expectedOutput,
      limits,
    });
    results.push(toSubmissionResult(raw, testCase, index));
    if (raw.status.id === COMPILATION_ERROR) break;
  }
  return results;
}
