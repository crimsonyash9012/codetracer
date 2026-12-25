import ReactMarkdown, { type Components } from "react-markdown";

/** Nothing renders LaTeX here, so show any that slips through as inline code. */
function unwrapLatex(text: string): string {
  return text.replace(/\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)/g, (_match, block?: string, inline?: string) => {
    const formula = (block ?? inline ?? "")
      .replace(/\\text\{([^}]*)\}/g, "$1")
      .replace(/\\(?:big|Big|bigg|Bigg|left|right)(?![a-zA-Z])/g, "")
      .replace(/`/g, "")
      .replace(/\s+/g, " ")
      .trim();
    return `\`${formula}\``;
  });
}

// A chat bubble has no room for a heading scale.
const Heading: Components["p"] = ({ children }) => <p className="mb-2 font-semibold last:mb-0">{children}</p>;

const COMPONENTS: Components = {
  p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
  h1: Heading,
  h2: Heading,
  h3: Heading,
  h4: Heading,
  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
  ul: ({ children }) => <ul className="mb-2 list-disc space-y-1 pl-5 last:mb-0">{children}</ul>,
  ol: ({ children }) => <ol className="mb-2 list-decimal space-y-1 pl-5 last:mb-0">{children}</ol>,
  code: ({ children }) => (
    <code className="break-words rounded bg-foreground/[0.07] px-1 py-0.5 font-code text-[0.86em]">{children}</code>
  ),
  pre: ({ children }) => <pre className="mb-2 overflow-x-auto last:mb-0">{children}</pre>,
  a: ({ children }) => <>{children}</>,
  img: () => null,
};

export function ChatMarkdown({ text }: { text: string }) {
  return <ReactMarkdown components={COMPONENTS}>{unwrapLatex(text)}</ReactMarkdown>;
}
