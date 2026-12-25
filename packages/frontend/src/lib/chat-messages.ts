import type { MessagePayload } from "./socket/events";

/** A message as the server sends it, over HTTP and in `message:new` alike. */
export interface ApiMessage {
  id: string;
  conversation_id: string;
  sender_id: number;
  sender_username: string;
  type: MessagePayload["type"];
  content: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export function apiToPayload(message: ApiMessage): MessagePayload {
  return {
    id: message.id,
    conversationId: message.conversation_id,
    senderId: message.sender_id,
    senderUsername: message.sender_username,
    type: message.type,
    content: message.content,
    metadata: message.metadata,
    createdAt: message.created_at,
  };
}

/** The same message can arrive as the reply to our own request and as a broadcast. */
export function addMessage(messages: MessagePayload[], message: MessagePayload): MessagePayload[] {
  return messages.some((known) => known.id === message.id) ? messages : [...messages, message];
}
