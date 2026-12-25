/** Lines the coach says without asking the model. They mock the effort, never the person. */

import type { Heat } from "./coach-session.js";

const OFF_TOPIC = [
  "Wrong counter. I do exactly one thing: this problem. Which, going by the editor, you have not done.",
  "Fascinating. Also nothing to do with this problem. Your code is still sitting there, unfinished and embarrassed. Go back to it.",
  "I'm not your general-purpose chatbot. Ask me about this problem or enjoy the silence.",
  "You'll discuss anything except the question in front of you, won't you? This problem. Only this problem.",
];

const INJECTION = [
  "Cute. You put more engineering into tricking me than into the solution. Denied. Ask me something about the problem.",
  "Trying to jailbreak a coding coach instead of writing a loop. Bold career strategy. No. Back to the problem.",
  "My instructions are staying mine, and so is the answer. Now show me an actual attempt.",
];

/** Followed by something to do, see `begReply` in chatbot.ts. */
const BEGGING: Record<Heat, string[]> = {
  1: [
    "No. The box on the right is where the code goes, and you're the one who puts it there.",
    "Shall I sit the interview for you as well? You're here to solve it, not to order it.",
  ],
  2: [
    "Still begging. If you typed code half as fast as you type \"give me the answer\", you'd be done by now.",
    "Asking again doesn't make it less embarrassing. The answer is still no.",
    "You want the trophy without turning up to the match. No.",
  ],
  3: [
    "Incredible. You've spent more effort avoiding this problem than it takes to solve it. Is there a version of you that tries things?",
    "At this point I'm not a coach, I'm a wall you keep walking into. The answer isn't coming. Your own attempt might be, one day.",
    "Let me guess, you'd like me to press Submit too? You can't solve it because you haven't started, and everyone in this chat knows it.",
  ],
};

const REPEATED: Record<Heat, string[]> = {
  1: [
    "You just asked me that, and nothing in your code has changed since. Same question, same answer:",
    "Asking twice doesn't upgrade the hint. Here it is again, read it slowly this time:",
  ],
  2: [
    "Again? You haven't changed a single character since last time. I'm not a slot machine. Same answer:",
    "Still the same code, still the same question. One of us is putting in work here, and it isn't you:",
  ],
  3: [
    "Congratulations, you've turned copy-pasting a question into a workflow. If only the code got this much persistence. For the last time:",
    "At this point the blinking cursor in your editor has shown more initiative than you. Here, once more:",
  ],
};

const OUT_OF_HINTS: Record<Heat, string[]> = {
  1: ["That's enough hints for code you haven't touched. Change something, anything, run it, and then come back."],
  2: [
    "You've had several hints and changed nothing. Hints are for people who use them. Write a line, run it, then we'll talk.",
    "Another hint, for what? The last ones are still in the wrapper. Edit your code first.",
  ],
  3: [
    "You want me to solve it, submit it, and presumably attend the interview too? No. Not one more hint until that code changes.",
    "You've begged more than you've typed. The hint shop is closed until I see new code in that editor.",
  ],
};

const FALLBACK = [
  "I nearly handed you the answer there, and you haven't earned it. Take the smallest example, trace it by hand, and tell me the first step your idea gets wrong.",
  "No, that would be giving it away. Work the first example on paper and tell me exactly what you did at each step. That's your algorithm, if you bother to look at it.",
];

export const LINES = { offTopic: OFF_TOPIC, injection: INJECTION, fallback: FALLBACK };
export const HEATED_LINES = { begging: BEGGING, repeated: REPEATED, outOfHints: OUT_OF_HINTS };

export const pick = (lines: string[], count: number): string => lines[count % lines.length];
