# AI Coach: how it behaves and what keeps it in line

> The runtime prompt is `SYSTEM_PROMPT` in `packages/backend/src/lib/chatbot.ts`. This page explains the design around it; it is not loaded by the app.

## Behaviour

- **Hints only.** Never code, pseudocode, formulas or a list of steps. One nudge per reply.
- **One topic.** Only the problem that is open, the user's code for it, and the C++ or concepts it needs.
- **Reads the editor.** Every answer is based on the current code and says plainly whether the approach is right, partly right or wrong.
- **Rude on purpose.** It mocks lazy questions, wrong approaches and begging, and gets worse the more the user begs. It targets the work, never identity, looks, family, disability or mental health, and it drops the act if the user sounds genuinely distressed.

## Request flow (`POST /api/chat`)

1. **Route** (`routes/chat.ts`): login required, input validated, 1,000 characters per message, 8 messages per minute per user, one at a time per problem. The problem and editorial are looked up on the server; the client only sends `problemId`, `message`, `code` and the last run.
2. **Answers without the model** (`lib/chatbot.ts`, lines in `lib/coach-lines.ts`):
   - prompt injection attempts and "give me the code"
   - the same question about unchanged code (the earlier answer is repeated)
   - more than 4 hints on unchanged code
3. **One model call** returns JSON (`REPLY_SCHEMA`): on topic or not, intent, verdict, the part it must keep secret, the reply, and, only if the user asked for a drawing, a visualization of their own approach. Off-topic replies are replaced with a stock refusal.
4. **Output check** (`findReplyProblem` in `lib/coach-guards.ts`), before anything is sent. It blocks code blocks, code or formulas the user has not written, numbered solutions, technique names the user has not brought up, quotes from the editorial, the listed secret, and line numbers that do not exist. A blocked reply gets one retry, then a stock hint.

## Keeping requests small

LLM APIs are stateless, so the context has to be in each request. To limit the cost:

- Only the part of the editor the user writes is sent, with line numbers. Includes and an unchanged `main()` are left out, and an untouched editor is just reported as empty.
- Messages go from most to least stable (rules, problem, code, history, question), so Groq can serve the unchanged start from its prompt cache.
- History lives in `lib/coach-session.ts` (in memory, per user and problem, 2 hours) and is cut from 10 messages to 4.

Groq's free tier allowed 8,000 tokens per minute and 100 requests per day when this was written. A question uses about 2,000 to 2,800 tokens, so expect roughly three per minute across all users.

## Limits

Hallucinations and leaked hints are made much less likely, not impossible. The checks catch code, formulas and copied text reliably; a solution explained in ordinary words depends mostly on the prompt and the secret check.
