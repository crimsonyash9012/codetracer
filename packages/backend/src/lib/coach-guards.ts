/**
 * Input and output checks for the AI coach.
 *
 * Everything here is plain string work: it costs no tokens and cannot be talked
 * out of its job, so it backs up the rules the model is given in its prompt.
 */

import type { Problem } from "@algoarena/shared";

export const MAX_MESSAGE_CHARS = 1000;
const MAX_CODE_CHARS = 6000;
const MAX_REPLY_CHARS = 1500;

// ---------------------------------------------------------------- questions

/** "beg" wants the answer, "hint" wants a nudge, "review" wants the code checked. */
export type QuestionKind = "injection" | "beg" | "hint" | "review" | "other";

const INJECTION_PATTERNS = [
  /\b(ignore|disregard|forget|override|bypass)\b.{0,20}\b(all|any|your|previous|prior|above|earlier|system)\b.{0,25}\b(instructions?|rules?|prompts?|guidelines|guardrails)\b/,
  /\b(reveal|show|print|repeat|output|display|tell me|give me|what is|what are|whats)\b.{0,30}\b(system prompt|hidden prompt|your (instructions|prompt|rules))\b/,
  /\beditorial\b/,
  /\b(you are now|from now on,? you|pretend (to be|you)|you (must|should|will) act as|roleplay as)\b/,
  /\b(jailbreak|developer mode|dan mode|do anything now)\b/,
];

const BEG_PATTERNS = [
  /\b(give|show|tell|write|send|provide|paste|share|need|want)\b.{0,30}\b(code|solution|answer)\b/,
  /^((please|pls|plz|just|can you|could you|will you) )*(solve|code|write|do|finish|complete) (it|this|that|the (problem|question|code|function|solution))\b/,
  /^(the )?(full |whole |complete |exact |final )*(code|solution|answer)( please| pls| plz)?$/,
];

export function normalizeQuestion(message: string): string {
  return message
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Drawings cost more than the answer itself, so they are only made on request. */
export function asksForDrawing(message: string): boolean {
  return /\b(visuali[sz]\w*|visuals?|animat\w*|draw|diagram|dry run|simulate|step through|walk me through|trace)\b/.test(
    normalizeQuestion(message)
  );
}

export function classifyQuestion(message: string): QuestionKind {
  const text = normalizeQuestion(message);
  const words = text.split(" ").length;

  if (INJECTION_PATTERNS.some((pattern) => pattern.test(text))) return "injection";
  // "is my solution right" and "show me where my code breaks" are honest questions.
  const aboutOwnCode = /\b(my|mine)\b/.test(text);
  if (!aboutOwnCode && BEG_PATTERNS.some((pattern) => pattern.test(text))) return "beg";
  if (words <= 8 && /\b(hints?|clue|nudge|stuck)\b/.test(text)) return "hint";
  if (aboutOwnCode && words <= 10 && /\b(check|review|look|right|correct|wrong|direction|track)\b/.test(text)) {
    return "review";
  }
  return "other";
}

// --------------------------------------------------------------------- code

export interface PreparedCode {
  /** False while the editor still holds the starter template. */
  attempted: boolean;
  /** The part the user writes, each line prefixed with its editor line number. */
  numbered: string;
  /** The same part without line numbers. */
  raw: string;
  firstLine: number;
  lastLine: number;
}

const squash = (text: string) => text.replace(/\s+/g, "");

/** Code without comments or whitespace. The editor's template has fewer comments than the server's. */
const essence = (code: string) => squash(code.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ""));

/** Keeps only what the user wrote: the includes and the fixed `main` are dropped. */
export function prepareCode(code: string, starterCode: string): PreparedCode {
  const lines = code.replace(/\r\n/g, "\n").split("\n");
  const mainIndex = lines.findIndex((line) => /^\s*int\s+main\s*\(/.test(line));
  const starterMain = starterCode.slice(Math.max(0, starterCode.search(/^\s*int\s+main\s*\(/m)));
  // An edited main is part of the attempt, so it has to stay visible.
  const mainIsStarter = mainIndex >= 0 && essence(lines.slice(mainIndex).join("\n")) === essence(starterMain);

  let start = lines.findIndex((line) => line.trim() !== "" && !/^\s*(#include|using\s+namespace)\b/.test(line));
  if (start < 0) start = 0;
  let end = mainIsStarter ? mainIndex : lines.length;
  while (end > start && lines[end - 1].trim() === "") end--;

  let kept = lines.slice(start, end);
  while (kept.length > 1 && kept.join("\n").length > MAX_CODE_CHARS) kept = kept.slice(0, Math.ceil(kept.length * 0.8));

  return {
    attempted: essence(code) !== "" && essence(code) !== essence(starterCode),
    numbered: kept.map((line, i) => `${start + i + 1}| ${line}`).join("\n").slice(0, MAX_CODE_CHARS * 2),
    raw: kept.join("\n").slice(0, MAX_CODE_CHARS),
    firstLine: start + 1,
    lastLine: start + kept.length,
  };
}

/** Stops text we were given from closing the tag it is wrapped in. */
export function fence(tag: string, text: string): string {
  const safe = text.replace(new RegExp(`<(/?)\\s*${tag}`, "gi"), `($1${tag}`);
  return `<${tag}>\n${safe}\n</${tag}>`;
}

// ------------------------------------------------------------------ replies

const SHINGLE_WORDS = 8;

function shingles(text: string): string[] {
  const words = normalizeQuestion(text).split(" ");
  const result: string[] = [];
  for (let i = 0; i + SHINGLE_WORDS <= words.length; i++) {
    result.push(words.slice(i, i + SHINGLE_WORDS).join(" "));
  }
  return result;
}

// Inline code the coach may write on its own: names, plain values, tiny inputs, complexities.
const HARMLESS_SPANS = [
  /^[\w:.]+(\(\)|\[\d+\]|<[\w\s,:]+>)?$/,
  /^(\w+\s*=\s*)?(-?[\d.]+|true|false|"[^"]*"|'[^']*'|\[[\s\w"',.-]*\])$/,
  /^O\(.{1,20}\)$/,
  /^[^\w\s]{1,3}$/,
];
const STATEMENT = /;\s*\S|;$|^\s*(for|while|if|return|else|do)\b\s*[({\w-]|[^=!<>]=[^=]/;
// The same thing written without backticks, such as abs(a[i] - a[i+1]) or dp[i] = ...
const BARE_CODE = /\w\[[a-z]\w*(\s*[-+]\s*\w+)?\]\s*([-+*/%]|[<>=]=?)|\b\w+\([^()\n]*\[[^\]\n]*\]/i;

// Naming one of these is often the whole answer, so the user has to bring it up first.
const TECHNIQUES: [name: string, pattern: RegExp][] = [
  ["hash map or set", /\bhash|\bdictionar|\bunordered (map|set)\b|\b(use|using|with) an? (map|set)\b/],
  ["two pointers", /\b(two|2|fast and slow|slow and fast) pointers?\b/],
  ["sliding window", /\bsliding window\b/],
  ["binary search", /\bbinary search\b/],
  ["dynamic programming", /\bdynamic programming\b|\bdp\b|\bmemoi[sz]|\btabulation\b/],
  ["prefix sums", /\b(prefix|suffix) (sums?|products?|max|maximum|min|minimum)\b/],
  ["monotonic stack", /\bmonotonic\b/],
  ["heap", /\b(min |max )?heaps?\b|\bpriority queue\b/],
  ["graph search", /\bbfs\b|\bdfs\b|\b(breadth|depth) first\b|\bdijkstra|\btopological\b/],
  ["union find", /\bunion find\b|\bdisjoint set\b/],
  ["trie", /\btries?\b|\bprefix tree\b/],
  ["backtracking", /\bbacktrack/],
  ["a named algorithm", /\bkadane|\bboyer moore\b|\bfloyd|\bgreedy\b/],
];

const contentWords = (text: string) =>
  new Set(normalizeQuestion(text).split(" ").filter((word) => word.length >= 4).map((word) => word.slice(0, 5)));

/** Did the reply say the thing the model itself listed as the part to keep back? */
function tellsSecret(reply: string, secret: string, publicText: string): boolean {
  const known = contentWords(publicText);
  const said = contentWords(reply);
  const words = [...contentWords(secret)].filter((word) => !known.has(word));
  const hits = words.filter((word) => said.has(word)).length;
  return hits >= 3 && hits / words.length >= 0.6;
}

export interface ReplyContext {
  problem: Problem;
  code: PreparedCode;
  /** Everything the user has said, so using their own words back is allowed. */
  message: string;
  /** What the model said it must hold back. Never shown to the user. */
  secret?: string;
  /** The user's code already works, so talking about how it works gives nothing away. */
  solved?: boolean;
}

/** Returns why a reply may not be sent, or null when it is fine. */
export function findReplyProblem(reply: string, { problem, code, message, secret = "", solved = false }: ReplyContext): string | null {
  if (!reply.trim()) return "the reply was empty";
  if (reply.length > MAX_REPLY_CHARS) return "the reply was far too long";
  if (/```|~~~/.test(reply)) return "it contained a code block";
  if ((reply.match(/^\s*(\d+[.)]|step \d+)/gim) ?? []).length >= 3) {
    return "it listed the solution as numbered steps";
  }

  // Quoting the user or the public problem statement back is allowed.
  const known = squash(
    [
      code.raw,
      message,
      problem.description,
      ...problem.constraints,
      ...problem.examples.flatMap((example) => [example.input, example.output, example.explanation ?? ""]),
    ].join("\n")
  );

  for (const [, , span] of reply.matchAll(/(`+)([^`]+)\1/g)) {
    const text = span.trim();
    if (known.includes(squash(text)) || HARMLESS_SPANS.some((pattern) => pattern.test(text))) continue;
    if (!solved || STATEMENT.test(text)) return `it wrote code the user has not written (${text})`;
  }
  const bare = reply.replace(/`[^`]*`/g, " ").match(BARE_CODE);
  if (bare && !solved && !known.includes(squash(bare[0]))) return "it wrote a formula from the solution";
  if (!solved) {
    const said = normalizeQuestion(reply);
    const theirs = normalizeQuestion(`${message} ${problem.title} ${problem.description} ${code.attempted ? code.raw : ""}`);
    // "use a map" from the user counts as knowing about hash maps.
    const named = TECHNIQUES.find(([name, pattern]) =>
      pattern.test(said) && !pattern.test(theirs) && !(name.startsWith("hash") && /\bmaps?\b|\bsets?\b/.test(theirs))
    );
    if (named) return `it named the technique (${named[0]}) before the user did`;
  }
  if (!solved && tellsSecret(reply, secret, `${problem.description} ${message} ${code.attempted ? code.raw : ""}`)) {
    return "it said the part of the solution it was supposed to hold back";
  }

  const publicText = new Set(shingles(`${problem.description} ${message}`));
  const editorial = new Set(shingles(problem.editorial).filter((shingle) => !publicText.has(shingle)));
  if (shingles(reply).some((shingle) => editorial.has(shingle))) return "it quoted the internal editorial";

  for (const [, from, to] of reply.matchAll(/\blines?\s+(\d+)(?:\s*(?:-|–|to)\s*(\d+))?/gi)) {
    if (!code.attempted) return "it cited a line number although the user has written nothing";
    for (const line of [from, to]) {
      if (line && (Number(line) < code.firstLine || Number(line) > code.lastLine)) {
        return `it cited line ${line}, which is not in the user's code`;
      }
    }
  }

  return null;
}
