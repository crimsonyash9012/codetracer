import { ChatOpenAI } from "@langchain/openai";

// Groq speaks the OpenAI protocol, so the OpenAI client works with a different base URL.
export const GROQ_BASE_URL = "https://api.groq.com/openai/v1";
export const GROQ_MODEL = "openai/gpt-oss-120b";

interface GroqModelOptions {
  reasoningEffort: "low" | "medium" | "high";
  /**
   * Upper bound on the reply, reasoning included. Keep prompt + this under 8K tokens:
   * Groq's free tier rejects requests larger than its per-minute token limit.
   */
  maxCompletionTokens: number;
  temperature?: number;
  maxRetries?: number;
  timeoutMs?: number;
  /** Makes the model answer with JSON that matches this schema. */
  jsonSchema?: { name: string; schema: Record<string, unknown> };
}

export function createGroqModel({
  reasoningEffort,
  maxCompletionTokens,
  temperature,
  maxRetries,
  timeoutMs,
  jsonSchema,
}: GroqModelOptions): ChatOpenAI {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error("GROQ_API_KEY is not set. Add it to packages/backend/.env and restart the server.");
  }

  return new ChatOpenAI({
    model: GROQ_MODEL,
    apiKey,
    temperature,
    maxRetries,
    timeout: timeoutMs,
    configuration: { baseURL: GROQ_BASE_URL },
    modelKwargs: {
      max_completion_tokens: maxCompletionTokens,
      reasoning_effort: reasoningEffort,
      // The reasoning can quote the editorial, which must never leave the server.
      include_reasoning: false,
      ...(jsonSchema && {
        response_format: { type: "json_schema", json_schema: { ...jsonSchema, strict: true } },
      }),
    },
  });
}

/** Groq says how long to wait when its per-minute limit is hit. Short waits beat an error. */
export async function waitOutRateLimit<T>(maxWaitSeconds: number, call: () => Promise<T>): Promise<T> {
  for (let waited = 0; ; ) {
    try {
      return await call();
    } catch (error) {
      const { status, headers } = (error ?? {}) as { status?: number; headers?: Headers };
      const seconds = Number(headers?.get?.("retry-after"));
      if (status !== 429 || !(seconds > 0) || waited + seconds > maxWaitSeconds) throw error;
      waited += seconds;
      await new Promise((resolve) => setTimeout(resolve, seconds * 1000));
    }
  }
}
