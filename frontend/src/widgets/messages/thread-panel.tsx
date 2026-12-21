import type { RefObject } from "react";
import { ArrowLeft, Loader2, RefreshCw, Send } from "lucide-react";
import { Button } from "@/shared/ui";
import { Card, CardContent } from "@/shared/ui/card";
import { Input } from "@/shared/ui";
import type {
  UserChatContact,
  UserChatMessage,
} from "@/entities/message";
import { formatContactName, formatTimestamp } from "@/features/messaging/lib/formatters";
import { shouldRenderMessageTimeSeparator } from "@/features/messaging/lib/message-time-separators";

type ThreadPanelProps = {
  currentUserId: string | null;
  selectedContact: UserChatContact | null;
  messages: UserChatMessage[];
  isDesktop: boolean;
  isLoadingMessages: boolean;
  isSendingMessage: boolean;
  draftMessage: string;
  connectionStatus: "connecting" | "connected" | "disconnected";
  messageListRef?: RefObject<HTMLDivElement | null>;
  lastMessageRef: RefObject<HTMLDivElement | null>;
  onMessageListScroll?: () => void;
  onBack: () => void;
  onDraftChange: (value: string) => void;
  onSendMessage: () => void | Promise<void>;
  onReconnect: () => void;
};

export function ThreadPanel({
  currentUserId,
  selectedContact,
  messages,
  isDesktop,
  isLoadingMessages,
  isSendingMessage,
  draftMessage,
  connectionStatus,
  messageListRef,
  lastMessageRef,
  onMessageListScroll,
  onBack,
  onDraftChange,
  onSendMessage,
  onReconnect,
}: ThreadPanelProps) {
  const connectionCopy = connectionStatus === "connected"
    ? "Connected"
    : connectionStatus === "connecting"
      ? "Connecting"
      : "Offline";

  return (
    <section className="flex min-h-[60vh] min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card lg:max-h-[calc(100dvh-16rem)] lg:min-h-[520px]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {!isDesktop && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-8 w-8 shrink-0 rounded-lg"
              onClick={onBack}
              aria-label="Back to contacts"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          )}
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-foreground">
              {selectedContact ? `Chat with ${formatContactName(selectedContact)}` : "Choose someone to message"}
            </h2>
            {selectedContact ? (
              <p className="text-xs text-muted-foreground">
                {selectedContact.role === "admin" ? "Admin Contact" : "Inspector Contact"}
              </p>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <span
            role="status"
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-elevated px-2 py-0.5 text-xs font-medium text-muted-foreground"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                connectionStatus === "connected"
                  ? "bg-fresh"
                  : connectionStatus === "connecting"
                    ? "bg-warning"
                    : "bg-muted-foreground"
              }`}
              aria-hidden="true"
            />
            {connectionCopy}
          </span>
          {connectionStatus === "disconnected" ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 rounded-lg px-2.5 text-xs"
              onClick={onReconnect}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reconnect
            </Button>
          ) : null}
        </div>
      </div>

      <Card className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-none border-0 bg-transparent">
        <CardContent className="flex min-h-0 flex-1 flex-col p-0">
          <div
            ref={messageListRef}
            onScroll={onMessageListScroll}
            className="min-h-0 flex-1 overflow-y-auto px-4 py-4"
          >
            {!selectedContact ? (
              <div className="flex h-full items-center justify-center text-center text-sm text-muted-foreground">
                <div className="space-y-1">
                  <p className="font-medium text-foreground">No conversation selected</p>
                  <p className="text-xs">Pick a contact to view and send messages.</p>
                </div>
              </div>
            ) : isLoadingMessages ? (
              <div className="flex h-full items-center justify-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading messages...
              </div>
            ) : messages.length === 0 ? (
              <div className="flex h-full items-center justify-center text-center text-sm text-muted-foreground">
                <div className="space-y-1">
                  <p className="font-medium text-foreground">No messages yet</p>
                  <p className="text-xs">Send the first message to start this thread.</p>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {messages.map((message, index) => {
                  const mine = message.sender_id === currentUserId;
                  const previousMessage = messages[index - 1];
                  const showTimeSeparator = shouldRenderMessageTimeSeparator(
                    previousMessage?.created_at ?? null,
                    message.created_at,
                  );

                  return (
                    <div key={message.id}>
                      {showTimeSeparator ? (
                        <div
                          role="separator"
                          aria-label={formatTimestamp(message.created_at)}
                          className="my-3 flex items-center gap-3 px-1 text-[11px] text-muted-foreground"
                        >
                          <span className="h-px flex-1 bg-border" aria-hidden="true" />
                          <span className="shrink-0">{formatTimestamp(message.created_at)}</span>
                          <span className="h-px flex-1 bg-border" aria-hidden="true" />
                        </div>
                      ) : null}
                      <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                        <div
                          className={`max-w-[82%] rounded-xl px-3.5 py-2 ${
                            mine
                              ? "bg-primary text-primary-foreground"
                              : "border border-border bg-surface-elevated text-foreground"
                          }`}
                        >
                          <p className="whitespace-pre-wrap text-sm leading-relaxed">
                            {message.content}
                          </p>
                          <p
                            className={`mt-1 text-right text-[10px] ${
                              mine ? "text-primary-foreground/75" : "text-muted-foreground"
                            }`}
                          >
                            {formatTimestamp(message.created_at)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={lastMessageRef} />
              </div>
            )}
          </div>

          <form
            className="flex items-center gap-2 border-t border-border bg-card p-3"
            onSubmit={(event) => {
              event.preventDefault();
              void onSendMessage();
            }}
          >
            <Input
              value={draftMessage}
              onChange={(event) => onDraftChange(event.target.value)}
              placeholder={
                selectedContact
                  ? "Type your message"
                  : "Choose someone to message"
              }
              aria-label={selectedContact ? "Type your message" : "Choose someone to message"}
              disabled={!selectedContact || isSendingMessage}
              maxLength={2000}
              className="h-10 rounded-lg"
            />
            <Button
              type="submit"
              disabled={!selectedContact || isSendingMessage || !draftMessage.trim()}
              className="h-10 gap-1.5 rounded-lg px-4"
            >
              {isSendingMessage ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Send
            </Button>
          </form>
        </CardContent>
      </Card>
    </section>
  );
}
