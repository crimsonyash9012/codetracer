

import { useState, useMemo, useCallback, useEffect } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { Panel, Group } from "react-resizable-panels";
import { Problem, SubmissionResult } from "../../types";
import { CodeEditor } from "../../components/editor/CodeEditor";
import { ChatPanel } from "../../components/chat/ChatPanel";
import { ProblemStatement } from "../../components/problems/ProblemStatement";
import { ResultsPanel } from "../../components/problems/ResultsPanel";
import { RecommendModal } from "../../components/problems/RecommendModal";
import { ResizeHandle } from "../../components/ui/ResizeHandle";
import { useJudge } from "../../hooks/useJudge";
import { useSubmissions } from "../../hooks/useSubmissions";
import { useFriends } from "../friends/FriendsContext";
import { Share2 } from "lucide-react";
import { api } from "../../lib/api-client";


export function ProblemWorkspace({ problem }: { problem: Problem }) {
  const { user } = useAuth();
  const [code, setCode] = useState(problem.starterCode);
  const [activeTab, setActiveTab] = useState<"description" | "chat">("description");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mode, setMode] = useState<"run" | "submit">("run");
  const [solvedStatus, setSolvedStatus] = useState<{ solved: boolean; solved_at: string | null } | null>(null);
  const [showRecommendModal, setShowRecommendModal] = useState(false);
  const [judgedCode, setJudgedCode] = useState<string | null>(null);
  const judge = useJudge();
  const { recordSubmission } = useSubmissions();
  const { refreshFriends } = useFriends();

  const isAuthenticated = !!user;
  const problemKey = String(problem.id);

  useEffect(() => {
    setActiveTab("description");
  }, [problemKey]);

  // Fetch solved status on mount
  useEffect(() => {
    if (!isAuthenticated) return;

    const fetchSolvedStatus = async () => {
      try {
        const data = await api.get<{ solved: boolean; solved_at: string | null }>(
          `/api/problems/${problem.id}/status`
        );
        setSolvedStatus(data);
      } catch (err) {
        console.error("Failed to fetch solved status:", err);
      }
    };

    fetchSolvedStatus();
  }, [problem.id, isAuthenticated]);

  // Track problem view activity for friends list
  useEffect(() => {
    if (!isAuthenticated) return;

    const trackActivity = async () => {
      try {
        await api.post("/api/users/activity/problem", { problem_id: problem.id });
      } catch (err) {
        console.error("Failed to track problem activity:", err);
      }
    };

    trackActivity();
  }, [problem.id, isAuthenticated]);

  const lastFailedResult = useMemo<SubmissionResult | null>(() => {
    if (judge.results.length === 0) return null;
    return judge.results.find((r) => !r.passed) ?? judge.results[0];
  }, [judge.results]);

  const handleRun = useCallback(() => {
    setIsSubmitting(false);
    setMode("run");
    const exampleCases = problem.testCases.slice(0, problem.examples.length);
    setJudgedCode(code);
    judge.submit(code, exampleCases, problem.judge0Limits);
  }, [code, problem, judge]);

  const handleSubmit = useCallback(() => {
    if (!isAuthenticated) return;
    setIsSubmitting(true);
    setMode("submit");
    setJudgedCode(code);
    judge.submit(code, problem.testCases, problem.judge0Limits);
  }, [code, problem, judge, isAuthenticated]);

  // Record submission when judge finishes (only for Submit, not Run)
  useEffect(() => {
    if (!isSubmitting || judge.loading || judge.results.length === 0) return;

    const submitToBackend = async () => {
      try {
        console.log('[ProblemWorkspace] Recording submission...', {
          problemId: problem.id,
          allPassed: judge.allPassed,
          isAuthenticated
        });

        const bestResult = judge.results.find((r) => !r.passed) ?? judge.results[0];
        await recordSubmission(problem.id, {
          problemId: problem.id,
          timestamp: new Date().toISOString(),
          status: judge.allPassed ? "Accepted" : bestResult.status.description,
          time: bestResult.time,
          memory: bestResult.memory,
        });

        console.log('[ProblemWorkspace] Submission recorded successfully');

        // Refetch solved status to update UI
        if (judge.allPassed) {
          console.log('[ProblemWorkspace] Refreshing solved status and friends list...');
          try {
            const data = await api.get<{ solved: boolean; solved_at: string | null }>(
              `/api/problems/${problem.id}/status`
            );
            setSolvedStatus(data);
            console.log('[ProblemWorkspace] Solved status updated:', data);

            // Refresh friends list so sidebar shows "solved" status
            refreshFriends();
            console.log('[ProblemWorkspace] Friends list refreshed');
          } catch (err) {
            console.error("Failed to refresh solved status:", err);
          }
        }
      } catch (error) {
        console.error('[ProblemWorkspace] Error recording submission:', error);
      } finally {
        setIsSubmitting(false);
      }
    };

    submitToBackend();
  }, [judge.loading, judge.results, judge.allPassed, isSubmitting, problem.id, recordSubmission, refreshFriends, isAuthenticated]);

  return (
    <>
      <div className="h-[calc(100vh-3.5rem-1px)]">
        <Group orientation="horizontal">
          {/* LEFT PANEL - Description / Chat */}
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
                    onClick={() => setActiveTab("chat")}
                    className={`px-4 py-2.5 text-sm font-medium transition-colors ${activeTab === "chat"
                      ? "border-b-2 border-primary text-primary"
                      : "text-muted-foreground hover:text-muted-foreground"
                      }`}
                  >
                    AI Coach
                  </button>
              </div>

              {/* Tab content */}
              {activeTab === "description" ? (
                <div className="flex-1 overflow-y-auto p-5">
                  <ProblemDescription
                    problem={problem}
                    solvedStatus={solvedStatus}
                    onRecommend={() => setShowRecommendModal(true)}
                    isAuthenticated={isAuthenticated}
                  />
                </div>
              ) : (
                <div className="flex-1 overflow-hidden">
                  <ChatPanel
                    problemId={problem.id}
                    code={code}
                    lastSubmissionResult={lastFailedResult}
                    codeChangedSinceRun={judgedCode !== null && judgedCode !== code}
                    isAuthenticated={isAuthenticated}
                  />
                </div>
              )}
            </div>
          </Panel>

          <ResizeHandle direction="horizontal" />

          {/* RIGHT PANEL - Code Editor + Test Cases */}
          <Panel defaultSize="55%" minSize="30%">
            <Group orientation="vertical">
              {/* Code editor */}
              <Panel defaultSize="65%" minSize="20%">
                <div className="h-full overflow-hidden p-2">
                  <CodeEditor code={code} onChange={setCode} onSubmit={handleRun} />
                </div>
              </Panel>

              <ResizeHandle direction="vertical" />

              {/* Bottom panel: test results */}
              <Panel defaultSize="35%" minSize="10%" maxSize="70%">
                <ResultsPanel
                  problem={problem}
                  results={judge.results}
                  mode={mode}
                  loading={judge.loading}
                  error={judge.error}
                  onRun={handleRun}
                  onSubmit={handleSubmit}
                  submitBlocked={isAuthenticated ? undefined : "Sign in to submit"}
                />
              </Panel>
            </Group>
          </Panel>
        </Group>
      </div>

      {/* Recommend Modal */}
      {showRecommendModal && user?.id && (
        <RecommendModal
          problem={problem}
          currentUserId={user.id}
          onClose={() => setShowRecommendModal(false)}
        />
      )}
    </>
  );
}

function ProblemDescription({
  problem,
  solvedStatus,
  onRecommend,
  isAuthenticated,
}: {
  problem: Problem;
  solvedStatus: { solved: boolean; solved_at: string | null } | null;
  onRecommend: () => void;
  isAuthenticated: boolean;
}) {
  const difficultyColor =
    problem.difficulty === "Easy"
      ? "text-emerald-400"
      : problem.difficulty === "Medium"
        ? "text-amber-400"
        : "text-red-400";

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {problem.title}
            </h1>
            {solvedStatus?.solved && (
              <div
                className="flex items-center gap-1 rounded-md border border-emerald-500/30 bg-primary/10 px-2 py-1"
                title={`You solved this problem on ${new Date(solvedStatus.solved_at!).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`}
              >
                <span className="text-sm font-medium text-emerald-400">
                  Solved ✅
                </span>
              </div>
            )}
          </div>
          {isAuthenticated && (
            <button
              onClick={onRecommend}
              className="flex items-center gap-2 rounded-md border border-border bg-muted/50 px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:border-primary/30 hover:bg-primary/10 hover:text-primary"
              title="Recommend to a friend"
            >
              <Share2 size={14} />
              <span>Recommend</span>
            </button>
          )}
        </div>
        <span className={`text-sm font-medium ${difficultyColor}`}>
          {problem.difficulty}
        </span>
        {!problem.id.startsWith('sp-') && (
          <div className="mt-1 flex flex-wrap gap-1">
            {problem.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-muted px-2 py-0.5 text-sm text-muted-foreground"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <ProblemStatement problem={problem} />
    </div>
  );
}
