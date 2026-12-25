import ReactMarkdown, { type Components } from "react-markdown";
import { Problem } from "../../types";

const MARKDOWN: Components = {
  p: ({ children }) => <p className="mb-3 last:mb-0">{children}</p>,
  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
  code: ({ children }) => (
    <code className="rounded bg-muted px-1 py-0.5 font-code text-[0.88em] text-foreground">{children}</code>
  ),
  ul: ({ children }) => <ul className="mb-3 list-disc space-y-1 pl-5 last:mb-0">{children}</ul>,
  li: ({ children }) => <li>{children}</li>,
};

/** Description, constraints and examples: the same in practice and in contests. */
export function ProblemStatement({ problem }: { problem: Problem }) {
  return (
    <>
      <div className="text-base leading-relaxed text-foreground">
        <ReactMarkdown components={MARKDOWN}>{problem.description}</ReactMarkdown>
      </div>

      {problem.constraints.length > 0 && (
        <div>
          <h3 className="mb-2 text-base font-semibold text-foreground">Constraints</h3>
          <ul className="list-disc space-y-1 pl-5 font-code text-sm text-foreground">
            {problem.constraints.map((constraint, i) => (
              <li key={i}>{constraint}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="space-y-3">
        <h3 className="text-base font-semibold text-foreground">Examples</h3>
        {problem.examples.map((example, i) => (
          <div key={i} className="rounded-md border border-border bg-card p-4">
            <h4 className="mb-2 text-sm font-medium text-muted-foreground">Example {i + 1}</h4>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 gap-y-1.5 text-sm">
              <dt className="text-muted-foreground">Input</dt>
              <dd className="whitespace-pre-wrap break-words font-code font-medium text-foreground">{example.input}</dd>
              <dt className="text-muted-foreground">Output</dt>
              <dd className="whitespace-pre-wrap break-words font-code font-medium text-foreground">
                {example.output}
              </dd>
            </dl>
            {example.explanation && (
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-foreground">{example.explanation}</p>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
