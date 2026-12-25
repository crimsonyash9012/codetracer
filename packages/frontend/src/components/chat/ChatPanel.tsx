

import { useState, useRef, useEffect } from "react";
import { ChatEvent, ChatMessage, ChatRequest, SubmissionResult } from "../../types";
import { ChatMarkdown } from "../../components/chat/ChatMarkdown";
import { VisualizationRenderer } from "../../components/chat/VisualizationRenderer";
import { saveChatHistory, loadChatHistory } from "../../lib/chat-storage";
import { API_BASE_URL, api, authHeader } from "../../lib/api-client";

const MAX_MESSAGE_CHARS = 1000; // Same limit as the server
const GENERIC_ERROR = "Sorry, something went wrong. Please try again.";

interface ChatPanelProps {
  problemId: string;
  code: string;
  lastSubmissionResult: SubmissionResult | null;
  codeChangedSinceRun: boolean;
  isAuthenticated: boolean;
}

export function ChatPanel({
  problemId,
  code,
  lastSubmissionResult,
  codeChangedSinceRun,
  isAuthenticated,
}: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Hydrate messages from localStorage on mount
  useEffect(() => {
    const storedMessages = loadChatHistory(problemId);
    if (storedMessages) {
      setMessages(storedMessages);
    }
  }, [problemId]);

  // Persist messages to localStorage whenever a non-streaming message is added/updated
  useEffect(() => {
    if (messages.length > 0 && !messages[messages.length - 1].streaming) {
      saveChatHistory(problemId, messages);
    }
  }, [messages, problemId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const isStreaming = messages.length > 0 && messages[messages.length - 1].streaming === true;

  async function handleSend() {
    if (!input.trim() || isStreaming) return;

    const userMessage = input.trim();
    setInput("");

    const request: ChatRequest = {
      problemId,
      message: userMessage,
      code,
      lastSubmissionResult,
      codeChangedSinceRun,
    };

    const updateLast = (updater: (msg: ChatMessage) => ChatMessage) => {
      setMessages((prev) => {
        const msgs = [...prev];
        msgs[msgs.length - 1] = updater(msgs[msgs.length - 1]);
        return msgs;
      });
    };
    const finish = (fallback: string) =>
      updateLast((msg) => ({ ...msg, content: msg.content || fallback, streaming: false, loadingViz: false }));

    setMessages((prev) => [
      ...prev,
      { role: "user", content: userMessage },
      { role: "assistant", content: "", streaming: true },
    ]);

    try {
      const response = await fetch(`${API_BASE_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeader() },
        body: JSON.stringify(request),
        credentials: "include",
      });

      if (!response.ok || !response.body) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        finish(response.status === 401 ? "Please sign in again to use the AI coach." : data?.error ?? GENERIC_ERROR);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop()!;

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          let event: ChatEvent;
          try {
            event = JSON.parse(line.slice(6)) as ChatEvent;
          } catch {
            continue;
          }

          if (event.type === "text") {
            const { text } = event;
            updateLast((msg) => ({ ...msg, content: text }));
          } else if (event.type === "visualizing") {
            updateLast((msg) => ({ ...msg, loadingViz: true }));
          } else if (event.type === "visualization") {
            const { data } = event;
            updateLast((msg) => ({ ...msg, visualization: data, loadingViz: false }));
          } else if (event.type === "error") {
            finish(event.message);
          }
        }
      }
      finish(GENERIC_ERROR);
    } catch {
      finish(GENERIC_ERROR);
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="flex h-full items-center justify-center p-4">
        <p className="text-sm text-muted-foreground">
          Sign in to use the AI coach.
        </p>
      </div>
    );
  }

  const handleClearChat = () => {
    setMessages([]);
    localStorage.removeItem(`algoarena-chat-${problemId}`);
    // The server keeps its own short memory of the conversation.
    api.delete(`/api/chat/${encodeURIComponent(problemId)}`).catch(() => undefined);
  };

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <h3 className="text-sm font-semibold text-foreground">AI Coach</h3>
        {messages.length > 0 && (
          <button
            onClick={handleClearChat}
            disabled={isStreaming}
            className="text-sm text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
            title="Clear chat history"
          >
            Clear Chat
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.length === 0 && (
          <div className="flex h-full items-center justify-center">
            <p className="text-sm text-muted-foreground">
              Ask a question about this problem...
            </p>
          </div>
        )}
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-lg px-3 py-2 text-[0.95rem] leading-relaxed ${
                msg.role === "user"
                  ? "bg-primary/15 text-foreground"
                  : "bg-muted text-foreground"
              }`}
            >
              {msg.content || msg.streaming ? (
                <div className="break-words">
                  {msg.role === "user" ? (
                    <span className="whitespace-pre-wrap">{msg.content}</span>
                  ) : (
                    <ChatMarkdown text={msg.content} />
                  )}
                  {msg.streaming && !msg.content && !msg.loadingViz && (
                    <div className="flex gap-1 py-1">
                      <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-500" style={{ animationDelay: "0ms" }} />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-500" style={{ animationDelay: "150ms" }} />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-500" style={{ animationDelay: "300ms" }} />
                    </div>
                  )}
                  {msg.loadingViz && (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex gap-1">
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500" style={{ animationDelay: "0ms" }} />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500" style={{ animationDelay: "150ms" }} />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500" style={{ animationDelay: "300ms" }} />
                      </div>
                      <span className="text-sm text-emerald-400">loading visualization...</span>
                    </div>
                  )}
                </div>
              ) : null}
              {msg.visualization && (
                <div className="mt-3">
                  <VisualizationRenderer data={msg.visualization} />
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-border p-3">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={MAX_MESSAGE_CHARS}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
            placeholder="Ask the AI coach..."
            className="flex-1 rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary"
            disabled={isStreaming}
          />
          <button
            onClick={handleSend}
            disabled={isStreaming || !input.trim()}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
