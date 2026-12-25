

import { useState, useEffect, useRef } from "react";
import { Send, Loader2, MessageSquare } from "lucide-react";
import { useChatSocket, useSocketEvent } from "../../hooks/useSocket";
import { getContestStatus, type ContestStatus } from "../../lib/contest-status";
import { addMessage, apiToPayload, type ApiMessage } from "../../lib/chat-messages";
import type { MessagePayload } from "../../lib/socket/events";
import { api } from "../../lib/api-client";

interface DiscussionTabProps {
  contestId: string;
  conversationId: string;
  startsAt: string;
  durationMinutes: number;
  currentUserId?: number;
  /** Take the height of the parent instead of a fixed one. */
  fill?: boolean;
}

export function DiscussionTab({
  contestId,
  conversationId,
  startsAt,
  durationMinutes,
  currentUserId,
  fill = false,
}: DiscussionTabProps) {
  const [messages, setMessages] = useState<MessagePayload[]>([]);
  const [loading, setLoading] = useState(true);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [messageInput, setMessageInput] = useState("");
  const { socket, isConnected } = useChatSocket();
  const messageListRef = useRef<HTMLDivElement>(null);

  // Recompute contest status periodically so UI updates at boundaries
  const [status, setStatus] = useState<ContestStatus>(() =>
    getContestStatus(startsAt, durationMinutes)
  );

  useEffect(() => {
    const interval = setInterval(() => {
      const newStatus = getContestStatus(startsAt, durationMinutes);
      setStatus((prev) => {
        if (prev !== newStatus) return newStatus;
        return prev;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [startsAt, durationMinutes]);

  // Fetch messages
  useEffect(() => {
    if (!conversationId) return;

    api.get<{ messages: ApiMessage[] }>(`/api/conversations/${conversationId}/messages?limit=100`)
      .then((data) => {
        setMessages((data.messages || []).map(apiToPayload));
        setLoading(false);
      })
      .catch((err) => {
        console.error("[DiscussionTab] Error fetching messages:", err);
        setLoading(false);
      });
  }, [conversationId]);

  // Join conversation room when socket connects
  useEffect(() => {
    if (socket && isConnected && conversationId) {
      // Join the conversation room so we receive message:new broadcasts
      socket.emit("conversation:join", { conversationId }, (result) => {
        if (!result.ok) {
          console.warn("[DiscussionTab] Failed to join conversation room:", result.error);
        }
      });

      return () => {
        socket.emit("conversation:leave", { conversationId }, () => {});
      };
    }
  }, [socket, isConnected, conversationId]);

  // Listen for new messages
  useSocketEvent(socket, "message:new", (payload: unknown) => {
    const message = apiToPayload((payload as { message: ApiMessage }).message);
    if (message.conversationId === conversationId) setMessages((prev) => addMessage(prev, message));
  });

  // Auto-scroll to bottom
  useEffect(() => {
    messageListRef.current?.scrollTo({ top: messageListRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim() || !currentUserId) return;

    setSendingMessage(true);

    try {
      // Our own message is shown from this reply, so it appears even if the socket is down.
      const { message } = await api.post<{ message: ApiMessage }>(`/api/conversations/${conversationId}/messages`, {
        type: "text",
        content: messageInput.trim(),
      });
      setMessages((prev) => addMessage(prev, apiToPayload(message)));
      setMessageInput("");
    } catch (err: any) {
      console.error("[DiscussionTab] Error sending message:", err);
      alert(err.data?.error || "Failed to send message");
    } finally {
      setSendingMessage(false);
    }
  };

  const canSendMessages = status === "active" && currentUserId;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className={`flex ${fill ? "h-full" : "h-[600px]"} flex-col rounded-lg border border-border bg-card`}>
      {/* Messages */}
      <div ref={messageListRef} className="min-h-0 flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <div className="text-center">
              <MessageSquare className="mx-auto h-12 w-12 text-zinc-600" />
              <p className="mt-4 text-sm text-muted-foreground">
                No messages yet. Start the conversation!
              </p>
            </div>
          </div>
        ) : (
          messages.map((message) => {
            const isCurrentUser = currentUserId && message.senderId === currentUserId;
            return (
              <div
                key={message.id}
                className={`flex ${isCurrentUser ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[70%] rounded-lg px-4 py-2 ${
                    isCurrentUser
                      ? "bg-primary text-white"
                      : "bg-muted text-foreground"
                  }`}
                >
                  {!isCurrentUser && (
                    <p className="mb-1 text-xs text-muted-foreground">
                      {message.senderUsername}
                    </p>
                  )}
                  <p className="break-words text-sm">{message.content}</p>
                  <p
                    className={`mt-1 text-xs ${
                      isCurrentUser ? "text-white/80" : "text-muted-foreground"
                    }`}
                  >
                    {new Date(message.createdAt).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Input */}
      <div className="border-t border-border p-4">
        {status === "upcoming" && (
          <div className="rounded-md bg-muted p-3 text-center text-sm text-muted-foreground">
            Chat will open when the contest begins
          </div>
        )}
        {status === "completed" && (
          <div className="rounded-md bg-muted p-3 text-center text-sm text-muted-foreground">
            Contest has ended. Chat is read-only.
          </div>
        )}
        {status === "active" && (
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <input
              type="text"
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              placeholder="Type a message..."
              disabled={!canSendMessages || sendingMessage}
              className="flex-1 rounded-md border border-border bg-muted px-3 py-2 text-sm text-foreground placeholder-zinc-500 focus:border-primary focus:outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!canSendMessages || !messageInput.trim() || sendingMessage}
              className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary disabled:opacity-50"
            >
              {sendingMessage ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
