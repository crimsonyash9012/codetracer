import { useEffect, useState, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Loader2, XCircle } from "lucide-react";
import { Problem, SubmissionResult } from "../../types";

const COMPILATION_ERROR = 6;

/** What went wrong, in words, for each Judge0 status. */
function describeFailure(status: SubmissionResult["status"], timeLimit: number): { title: string; help: string } {
  switch (status.id) {
    case 4:
      return { title: "Wrong answer", help: "Your code ran, but its output is not what was expected." };
    case 5:
      return {
        title: "Time limit exceeded",
        help: `Your code was stopped after ${timeLimit} seconds. Look for a loop that never ends, or a faster approach.`,
      };
    case COMPILATION_ERROR:
      return {
        title: "Compilation error",
        help: "Your code did not compile, so no test was run. Start with the first error; the others often follow from it.",
      };
    case 7:
      return {
        title: "Runtime error: invalid memory access",
        help: "Your code crashed. Look for an index outside a vector or string, a null pointer, or endless recursion.",
      };
    case 9:
      return { title: "Runtime error: arithmetic", help: "Your code crashed. Look for a division or modulo by zero." };
    case 10:
      return {
        title: "Runtime error: program aborted",
        help: "Your code crashed on an uncaught exception, such as .at() or stoi() with an invalid value.",
      };
    case 11:
      return { title: "Runtime error", help: "Your program ended with an error code instead of finishing normally." };
    default:
      return status.id >= 13
        ? { title: "The judge had a problem", help: "This is not caused by your code. Please run it again." }
        : { title: status.description, help: "Your code crashed while running." };
  }
}

function Block({ label, children, tone = "plain" }: { label: ReactNode; children: ReactNode; tone?: "plain" | "error" | "ok" }) {
  const border = tone === "error" ? "border-red-400/50" : tone === "ok" ? "border-emerald-400/50" : "border-border";
  return (
    <div className="min-w-0">
      <p className="mb-1 text-sm text-muted-foreground">{label}</p>
      <pre
        className={`max-h-72 overflow-auto whitespace-pre-wrap break-words rounded border bg-card p-2.5 font-code text-sm leading-relaxed text-foreground ${border}`}
      >
        {children}
      </pre>
    </div>
  );
}

const values = (text: string) => text.split(/\s+/).filter(Boolean);

/** Marks every value that differs from the one expected in the same place. */
function MarkedOutput({ output, expected }: { output: string; expected: string }) {
  const wanted = values(expected);
  let position = 0;
  return (
    <>
      {output.split(/(\s+)/).map((part, i) => {
        if (!part.trim()) return part;
        const wrong = part !== wanted[position++];
        return wrong ? (
          <mark key={i} className="rounded-sm bg-red-500/15 text-red-400">
            {part}
          </mark>
        ) : (
          part
        );
      })}
    </>
  );
}

function describeDifference(output: string, expected: string): string | null {
  const got = values(output);
  const wanted = values(expected);
  if (got.length === 0) return "Your code printed nothing.";
  if (wanted.length === 0) return "Nothing should have been printed.";
  const index = wanted.findIndex((value, i) => value !== got[i]);
  if (index < 0) return `Your output has ${got.length - wanted.length} extra value(s) at the end.`;
  if (index >= got.length) return `Your output stops too early: value ${index + 1} should be ${wanted[index]}.`;
  if (wanted.length === 1) return null;
  return `First difference at value ${index + 1}: expected ${wanted[index]}, got ${got[index]}.`;
}

function CompilerWarnings({ text }: { text: string }) {
  return (
    <details className="text-sm text-muted-foreground">
      <summary className="cursor-pointer select-none hover:text-foreground">
        Compiler warnings (they do not affect your result)
      </summary>
      <pre className="mt-2 max-h-60 overflow-auto whitespace-pre-wrap break-words rounded border border-border bg-card p-2.5 font-code text-xs leading-relaxed">
        {text}
      </pre>
    </details>
  );
}

function CaseDetails({ problem, result }: { problem: Problem; result: SubmissionResult }) {
  const failure = result.passed ? null : describeFailure(result.status, problem.judge0Limits.cpu_time_limit);
  const output = result.stdout?.trim() ?? "";
  const testCase = problem.testCases[result.testCaseIndex];
  // Case i was made from example i, which is easier to read than the raw input.
  const input = problem.examples[result.testCaseIndex]?.input ?? result.input;
  const wrongAnswer = result.status.id === 4;
  const comparable = wrongAnswer && !testCase?.match && !testCase?.alsoAccepted;
  const difference = comparable ? describeDifference(output, result.expectedOutput) : null;

  return (
    <div className="space-y-3 p-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className={`font-medium ${result.passed ? "text-emerald-400" : "text-red-400"}`}>
          {failure?.title ?? "Passed"}
        </span>
        {Number(result.time) > 0 && <span className="text-muted-foreground">{result.time}s</span>}
        {!!result.memory && (
          <span className="text-muted-foreground">{(result.memory / 1024).toFixed(1)} MB</span>
        )}
      </div>
      {failure && <p className="text-sm text-foreground">{difference ?? failure.help}</p>}

      <Block label="Input">{input}</Block>
      <div className="grid gap-3 sm:grid-cols-2">
        <Block label="Expected output">{result.expectedOutput || <Empty text="(nothing)" />}</Block>
        <Block label="Your output" tone={result.passed ? "ok" : "error"}>
          {!output ? (
            <Empty text="(nothing)" />
          ) : comparable ? (
            <MarkedOutput output={output} expected={result.expectedOutput} />
          ) : (
            output
          )}
        </Block>
      </div>
      {wrongAnswer && testCase?.match && (
        <p className="text-sm text-muted-foreground">Results may be in any order; the order is not why this failed.</p>
      )}

      {result.stderr && (
        <Block
          label={result.passed || wrongAnswer ? "Your debug output (stderr)" : "Error message"}
          tone={result.passed || wrongAnswer ? "plain" : "error"}
        >
          {result.stderr}
        </Block>
      )}
      {result.compile_output && <CompilerWarnings text={result.compile_output} />}
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <span className="text-muted-foreground">{text}</span>;
}

interface ResultsPanelProps {
  problem: Problem;
  results: SubmissionResult[];
  /** Which button produced the results, or is producing them now. */
  mode: "run" | "submit";
  loading: boolean;
  error: string | null;
  onRun: () => void;
  onSubmit: () => void;
  /** Why the button cannot be used, shown as its tooltip. */
  runBlocked?: string;
  submitBlocked?: string;
  /** Shown next to the verdict once a submission is accepted. */
  acceptedNote?: ReactNode;
}

/** Run and Submit buttons, the verdict, and what happened in each test case. */
export function ResultsPanel({
  problem,
  results,
  mode,
  loading,
  error,
  onRun,
  onSubmit,
  runBlocked,
  submitBlocked,
  acceptedNote,
}: ResultsPanelProps) {
  const [selected, setSelected] = useState(0);

  // Open on the first failing case: that is what the user has to look at.
  useEffect(() => {
    setSelected(Math.max(0, results.findIndex((result) => !result.passed)));
  }, [results]);

  const passed = results.filter((result) => result.passed).length;
  const allPassed = results.length > 0 && passed === results.length;
  const firstFailure = results.find((result) => !result.passed);
  const compileError = firstFailure?.status.id === COMPILATION_ERROR ? firstFailure : undefined;
  const total = mode === "submit" ? problem.testCases.length : Math.min(problem.examples.length, problem.testCases.length);
  const current = results[selected];

  return (
    <div className="flex h-full flex-col border-t border-border">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border px-3 py-2">
        <button
          onClick={onRun}
          disabled={loading || !!runBlocked}
          title={runBlocked}
          className="rounded-md border border-muted-foreground/50 px-4 py-1.5 text-sm text-foreground transition-colors hover:bg-muted disabled:opacity-50"
        >
          {loading && mode === "run" ? "Running..." : "Run"}
        </button>
        <button
          onClick={onSubmit}
          disabled={loading || !!submitBlocked}
          title={submitBlocked}
          className="rounded-md bg-primary px-4 py-1.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {loading && mode === "submit" ? "Judging..." : "Submit"}
        </button>

        <div role="status" className="flex items-center gap-1.5 text-sm font-medium">
          {!loading && allPassed && (
            <span className="flex items-center gap-1.5 text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              {mode === "submit" ? "Accepted" : `${passed} of ${results.length} examples passed`}
            </span>
          )}
          {!loading && firstFailure && (
            <span className="flex items-center gap-1.5 text-red-400">
              <XCircle className="h-4 w-4" />
              {compileError ? "Compilation error" : `${passed} of ${results.length} tests passed`}
            </span>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex h-full items-center justify-center gap-2 p-4 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Running your code on {total} {mode === "submit" ? "test" : "example"}
            {total === 1 ? "" : "s"}...
          </div>
        ) : error ? (
          <div className="flex items-start gap-2 p-4 text-sm text-red-400">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>Your code was not judged: {error}</p>
          </div>
        ) : compileError ? (
          <div className="space-y-3 p-3">
            <p className="text-sm text-foreground">
              {describeFailure(compileError.status, problem.judge0Limits.cpu_time_limit).help}
            </p>
            <Block label="Compiler output" tone="error">
              {compileError.compile_output ?? compileError.stderr ?? "The compiler gave no details."}
            </Block>
          </div>
        ) : current ? (
          <>
            {allPassed && (
              <p className="border-b border-border px-3 py-2 text-sm text-foreground">
                {mode === "submit"
                  ? acceptedNote ?? `Well done, all ${results.length} tests passed.`
                  : "The examples work. Press Submit to have your solution judged."}
              </p>
            )}
            <div role="tablist" aria-label="Test cases" className="flex flex-wrap gap-1 border-b border-border px-3 py-1.5">
              {results.map((result, i) => (
                <button
                  key={i}
                  role="tab"
                  aria-selected={selected === i}
                  onClick={() => setSelected(i)}
                  className={`flex items-center gap-1.5 rounded px-2 py-1 text-sm transition-colors ${
                    selected === i ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {result.passed ? (
                    <CheckCircle2 aria-label="Passed" className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <XCircle aria-label="Failed" className="h-3.5 w-3.5 text-red-400" />
                  )}
                  Case {i + 1}
                </button>
              ))}
            </div>
            <CaseDetails problem={problem} result={current} />
          </>
        ) : (
          <div className="flex h-full items-center justify-center p-4 text-center text-sm text-muted-foreground">
            Run tries your code on the examples. Submit has it judged.
          </div>
        )}
      </div>
    </div>
  );
}
