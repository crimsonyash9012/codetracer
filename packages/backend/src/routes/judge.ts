/**
 * Judge0 proxy routes
 */

import { Router } from 'express';
import type { Request, Response } from 'express';
import { judgeCode } from '../lib/verdict.js';
import type { JudgeRequest, JudgeResponse } from '@algoarena/shared';

const router = Router();

/**
 * POST /api/judge
 * Run code against test cases using Judge0
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const body = req.body as JudgeRequest;
    const { sourceCode, languageId, testCases, judge0Limits } = body;

    if (!sourceCode || !testCases || testCases.length === 0) {
      res.status(400).json({ error: "Missing required fields: sourceCode, testCases" });
      return;
    }

    const results = await judgeCode(sourceCode, languageId, testCases, judge0Limits);
    const allPassed = results.every((r) => r.passed);

    res.json({ results, allPassed } as JudgeResponse);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    res.status(500).json({ error: message });
  }
});

export default router;
