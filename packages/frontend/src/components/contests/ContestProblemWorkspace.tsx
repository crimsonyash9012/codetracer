

import { useState, useCallback, useEffect } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { Panel, Group } from "react-resizable-panels";
import { Problem, SubmissionResult } from "../../types";
import { CodeEditor } from "../../components/editor/CodeEditor";
import { CountdownTimer } from "../../components/contests/CountdownTimer";
import { LeaderboardTab } from "../../components/contests/LeaderboardTab";
import { DiscussionTab } from "../../components/contests/DiscussionTab";
import { ProblemStatement } from "../../components/problems/ProblemStatement";
import { ResultsPanel } from "../../components/problems/ResultsPanel";
import { ResizeHandle } from "../../components/ui/ResizeHandle";
import { getContestStatus, type ContestStatus } from "../../lib/contest-status";
import { useJudge } from "../../hooks/useJudge";
import { ApiError, api } from "../../lib/api-client";

type TabType = "description" | "leaderboard" | "discussion";

interface ContestProblemWorkspaceProps {
  problem: Problem;
  contestId: string;
  contestTitle: string;
  contestStartsAt: string;
  contestDuration: number;
  conversationId?: string;
}

export function ContestProblemWorkspace({
  problem,
  contestId,
  contestTitle,
  contestStartsAt,
  contestDuration,
  conversationId,
}: ContestProblemWorkspaceProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const judge = useJudge();
  const [code, setCode] = useState(problem.starterCode);
  const [activeTab, setActiveTab] = useState<TabType>("description");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mode, setMode] = useState<"run" | "submit">("run");
  const [submission, setSubmission] = useState<{ results: SubmissionResult[]; score: number } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isAuthenticated = !!user;
  const endsAt = new Date(new Date(contestStartsAt).getTime() + contestDuration * 60000);

  // Recompute contest status periodically so submit button disables at end
  const [status, setStatus] = useState(() => getContestStatus(contestStartsAt, contestDuration));

  useEffect(() => {
    const interval = setInterval(() => {
      const newStatus = getContestStatus(contestStartsAt, contestDuration);
      setStatus((prev) => {
        if (prev !== newStatus) return newStatus;
        return prev;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [contestStartsAt, contestDuration]);

  const handleRun = useCallback(() => {
    setMode("run");
    setSubmission(null);
    const exampleCases = problem.testCases.slice(0, problem.examples.length);
    judge.submit(code, exampleCases, problem.judge0Limits);
  }, [code, problem, judge]);

  const handleSubmit = useCallback(async () => {
    if (!isAuthenticated || status !== "active") return;

    setMode("submit");
    setIsSubmitting(true);
    setSubmission(null);
    setSubmitError(null);

    try {
      const data = await api.post<{ submission: { score: number }; results: SubmissionResult[] }>(
        `/api/contests/${contestId}/submit`,
        { problem_id: problem.id, code }
      );
      setSubmission({ results: data.results, score: data.submission.score });
    } catch (err) {
      console.error("[ContestProblemWorkspace] Error:", err);
      judge.reset();
      const details = err instanceof ApiError ? (err.data as { error?: string } | undefined)?.error : undefined;
      setSubmitError(details ?? "the server could not be reached. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }, [code, problem, contestId, isAuthenticated, status, judge]);

  const blocked = !isAuthenticated
    ? "Sign in first"
    : status !== "active"
      ? "The contest is not active"
      : undefined;

  const handleContestEnd = () => {
    navigate(`/contests/${contestId}`);
  };

  return (
    <div className="flex h-[calc(100vh-3.5rem-1px)] flex-col">
      {/* Contest Header */}
      <div className="flex items-center justify-between border-b border-border bg-background px-4 py-3">
        <div className="flex items-center gap-4">
          <Link
            to={`/contests/${contestId}`}
            className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Contest
          </Link>
          <span className="text-muted-foreground">|</span>
          <span className="text-sm text-muted-foreground">{contestTitle}</span>
          <span className="text-muted-foreground">|</span>
          <span className="text-sm text-muted-foreground">{problem.title}</span>
        </div>

        <CountdownTimer
          targetTime={endsAt.getTime()}
          label="Time Remaining"
          onComplete={handleContestEnd}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden">
        <Group orientation="horizontal">
          {/* LEFT PANEL */}
          <Panel defaultSize="45%" minSize="20%" maxSize="70%">
            <div className="flex h-full flex-col border-r border-border">
              {/* Tab bar */}
              <div className="flex border-b border-border">
                <button
                  onClick={() => setActiveTab("description")}
                  className={`px-4 py-2.5 text-sm font-medium transition-colors ${activeTab === "description"
                    ? "border-b-2 border-primary text-primary"
                    : "text-muted-foreground hover:text-muted-foreground"
                    }`}
                >
                  Description
                </button>
                <button
                  onClick={() => setActiveTab("leaderboard")}
                  className={`px-4 py-2.5 text-sm font-medium transition-colors ${activeTab === "leaderboard"
                    ? "border-b-2 border-primary text-primary"
                    : "text-muted-foreground hover:text-muted-foreground"
                    }`}
                >
                  Leaderboard
                </button>
                <button
                  onClick={() => setActiveTab("discussion")}
                  className={`px-4 py-2.5 text-sm font-medium transition-colors ${activeTab === "discussion"
                    ? "border-b-2 border-primary text-primary"
                    : "text-muted-foreground hover:text-muted-foreground"
                    }`}
                >
                  Discussion
                </button>
              </div>

              {/* Tab content */}
              <div className="flex-1 overflow-hidden">
                {activeTab === "description" && (
                  <div className="h-full overflow-y-auto p-5">
                    <ProblemDescription problem={problem} />
                  </div>
                )}

                {activeTab === "leaderboard" && (
                  <div className="h-full overflow-y-auto p-4">
                    <LeaderboardTab
                      contestId={contestId}
                      currentUserId={user?.id as number}
                    />
                  </div>
                )}

                {activeTab === "discussion" && conversationId && (
                  <div className="h-full p-4">
                    <DiscussionTab
                      contestId={contestId}
                      conversationId={conversationId}
                      fill
                      startsAt={contestStartsAt}
                      durationMinutes={contestDuration}
                      currentUserId={user?.id as number}
                    />
                  </div>
                )}
              </div>
            </div>
          </Panel>

          <ResizeHandle direction="horizontal" />

          {/* RIGHT PANEL */}
          <Panel defaultSize="55%" minSize="30%">
            <Group orientation="vertical">
              {/* Code editor */}
              <Panel defaultSize="65%" minSize="30%">
                <div className="h-full overflow-hidden p-2">
                  <CodeEditor code={code} onChange={setCode} onSubmit={handleSubmit} />
                </div>
              </Panel>

              <ResizeHandle direction="vertical" />

              {/* Bottom panel: Run/Submit + Test Cases */}
              <Panel defaultSize="35%" minSize="10%" maxSize="50%">
                <ResultsPanel
                  problem={problem}
                  results={submission?.results ?? judge.results}
                  mode={mode}
                  loading={judge.loading || isSubmitting}
                  error={mode === "submit" ? submitError : judge.error}
                  onRun={handleRun}
                  onSubmit={handleSubmit}
                  runBlocked={blocked}
                  submitBlocked={blocked}
                  acceptedNote={
                    <>
                      All tests passed: this problem is worth {submission?.score} points.{" "}
                      <Link to={`/contests/${contestId}`} className="font-medium text-primary underline underline-offset-4">
                        Back to the contest
                      </Link>
                    </>
                  }
                />
              </Panel>
            </Group>
          </Panel>
        </Group>
      </div>
    </div>
  );
}

function ProblemDescription({ problem }: { problem: Problem }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="mb-2 text-2xl font-semibold tracking-tight text-foreground">
          {problem.title}
        </h1>
        <div className="flex items-center gap-2">
          <span
            className={`rounded-md px-2 py-1 text-sm font-medium ${problem.difficulty === "Easy"
              ? "bg-primary/10 text-emerald-400"
              : problem.difficulty === "Medium"
                ? "bg-yellow-500/10 text-yellow-400"
                : "bg-red-500/10 text-red-400"
              }`}
          >
            {problem.difficulty}
          </span>
          <span className="text-sm text-muted-foreground">{problem.category}</span>
        </div>
      </div>

      <ProblemStatement problem={problem} />
    </div>
  );
}
