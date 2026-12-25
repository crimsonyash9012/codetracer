import { SubmissionResult } from './judge';
import { VisualizationData } from './visualization';

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  visualization?: VisualizationData;
}

/**
 * What the client sends to the AI coach. The server looks up the problem and its
 * editorial, and remembers the conversation, so neither is part of the request.
 */
export interface ChatRequest {
  problemId: string;
  message: string;
  code: string;
  lastSubmissionResult: SubmissionResult | null;
  /** True when the code was edited after `lastSubmissionResult` was produced. */
  codeChangedSinceRun: boolean;
}

/** Server-sent events emitted by POST /api/chat. */
export type ChatEvent =
  | { type: "text"; text: string }
  | { type: "visualizing" }
  | { type: "visualization"; data: VisualizationData }
  | { type: "done" }
  | { type: "error"; message: string };
