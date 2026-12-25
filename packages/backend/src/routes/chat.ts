/**
 * AI chat/coach routes
 */

import { Router } from 'express';
import type { Request, Response } from 'express';
import type { ChatEvent, ChatRequest, SubmissionResult } from '@algoarena/shared';
import { authenticate } from '../middleware/auth.js';
import { getProblemById } from '../data/problems.js';
import { askCoach } from '../lib/chatbot.js';
import { MAX_MESSAGE_CHARS } from '../lib/coach-guards.js';
import { clearCoachConversation, getCoachSession, takeMessageSlot } from '../lib/coach-session.js';

const router = Router();

const MAX_CODE_CHARS = 50_000;

const isText = (value: unknown): value is string => typeof value === 'string';
const textOrNull = (value: unknown): string | null => (isText(value) ? value : null);

/** Copies only the fields the coach uses, whatever else the client sent. */
function parseResult(value: unknown): SubmissionResult | null {
  if (typeof value !== 'object' || value === null) return null;
  const raw = value as Partial<SubmissionResult>;
  if (typeof raw.status?.id !== 'number' || !isText(raw.status.description)) return null;
  return {
    testCaseIndex: Number(raw.testCaseIndex) || 0,
    status: { id: raw.status.id, description: raw.status.description.slice(0, 60) },
    stdout: textOrNull(raw.stdout),
    stderr: textOrNull(raw.stderr),
    compile_output: textOrNull(raw.compile_output),
    time: null,
    memory: null,
    input: textOrNull(raw.input) ?? '',
    expectedOutput: textOrNull(raw.expectedOutput) ?? '',
    passed: raw.passed === true,
  };
}

/** Provider errors can name keys and accounts, so the user only sees one of these. */
function friendlyError(error: unknown): string {
  const status = (error as { status?: unknown } | null)?.status;
  if (status === 429) return "You've worn me out. The AI's usage limit is reached, so go write some code and try again in a minute.";
  if (status === 401 || status === 403 || (error instanceof Error && error.message.includes('GROQ_API_KEY'))) {
    return "The AI coach isn't set up correctly on the server. Check GROQ_API_KEY.";
  }
  return 'The AI coach ran into a problem. Please try again.';
}

/**
 * POST /api/chat
 * Answers one message via SSE. See ChatEvent in @algoarena/shared for the events.
 * The text arrives in one piece, because it is checked before anything is sent.
 */
router.post('/', authenticate, async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Partial<Record<keyof ChatRequest, unknown>>;
  const message = isText(body.message) ? body.message.trim() : '';

  if (!message || !isText(body.problemId) || !isText(body.code)) {
    res.status(400).json({ error: 'Missing required fields: problemId, message, code' });
    return;
  }
  if (message.length > MAX_MESSAGE_CHARS) {
    res.status(400).json({ error: `That's an essay, not a question. Keep it under ${MAX_MESSAGE_CHARS} characters.` });
    return;
  }
  if (body.code.length > MAX_CODE_CHARS) {
    res.status(400).json({ error: 'Your code is too long for the AI coach to read.' });
    return;
  }
  const problem = getProblemById(body.problemId);
  if (!problem) {
    res.status(404).json({ error: 'Problem not found' });
    return;
  }

  const userId = req.user!.id;
  const session = getCoachSession(userId, problem.id);
  if (session.busy) {
    res.status(429).json({ error: "I'm still answering your last question. Patience." });
    return;
  }
  if (!takeMessageSlot(userId)) {
    res.status(429).json({ error: 'Slow down. You are typing questions faster than you are typing code. Try again in a minute.' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const sendEvent = (event: ChatEvent) => res.write(`data: ${JSON.stringify(event)}\n\n`);

  session.busy = true;
  try {
    const request: ChatRequest = {
      problemId: problem.id,
      message,
      code: body.code,
      lastSubmissionResult: parseResult(body.lastSubmissionResult),
      codeChangedSinceRun: body.codeChangedSinceRun === true,
    };
    for await (const event of askCoach(problem, request, session)) sendEvent(event);
    sendEvent({ type: 'done' });
  } catch (error) {
    console.error('[chat] AI coach request failed:', error instanceof Error ? error.message : error);
    sendEvent({ type: 'error', message: friendlyError(error) });
  } finally {
    session.busy = false;
    res.end();
  }
});

/**
 * DELETE /api/chat/:problemId
 * Forgets the conversation about one problem.
 */
router.delete('/:problemId', authenticate, (req: Request, res: Response) => {
  clearCoachConversation(req.user!.id, req.params.problemId);
  res.status(204).end();
});

export default router;
