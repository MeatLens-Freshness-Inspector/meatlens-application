import { useAuth } from "@/entities/user";
import { MessagesHeader } from "@/widgets/messages";
import { ThreadPanel } from "@/widgets/messages";
import { ContactsPanel } from "@/widgets/messages";
import { useMessages } from "@/features/messaging";

export default function MessagesPage() {
  const { isOnlineAuthenticated } = useAuth();
  const {
    currentUserId,
    isAdmin,
    isOnlineAuthenticated: messagesOnline,
    isDesktop,
    filteredContacts,
    selectedContactId,
    selectedContact,
    messages,
    draftMessage,
    contactSearch,
    mobilePanel,
    isLoadingContacts,
    isLoadingMessages,
    isSendingMessage,
    messageStreamStatus,
    messageListRef,
    lastMessageRef,
    showContactsPanel,
    showThreadPanel,
    setDraftMessage,
    setContactSearch,
    setMobilePanel,
    handleRefreshContacts,
    handleSelectContact,
    handleSendMessage,
    handleReconnectMessages,
    handleMessageListScroll,
  } = useMessages();

  if (!isOnlineAuthenticated || !messagesOnline) {
    return (
      <div className="min-h-screen overflow-x-hidden bg-background pb-24">
        <div className="mx-auto w-full max-w-3xl px-4 pt-6">
          <div className="rounded-xl border border-border bg-card p-6 sm:p-8">
            <p className="text-xs font-medium text-primary">
              Online only
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
              Messages pause when the app is offline.
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Your cached inspections and profile basics still work offline, but direct messaging
              requires a live backend session and reconnect will resume it automatically.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const showMessagesHeader = isDesktop || mobilePanel === "contacts";

  return (
    <div className="min-h-screen overflow-x-hidden bg-background pb-24">
      <div className="mx-auto w-full max-w-5xl min-w-0 px-4 pt-5">
        {showMessagesHeader ? (
          <MessagesHeader />
        ) : null}

        <div
          className={`grid min-w-0 gap-4 lg:grid-cols-[minmax(290px,0.95fr)_minmax(0,1.05fr)] ${
            showMessagesHeader ? "mt-4" : ""
          }`}
        >
          {showContactsPanel && (
            <ContactsPanel
              contacts={filteredContacts}
              selectedContactId={selectedContactId}
              contactSearch={contactSearch}
              isAdmin={isAdmin}
              isLoadingContacts={isLoadingContacts}
              onSearchChange={setContactSearch}
              onRefresh={handleRefreshContacts}
              onSelectContact={handleSelectContact}
            />
          )}

          {showThreadPanel && (
            <ThreadPanel
              currentUserId={currentUserId}
              selectedContact={selectedContact}
              messages={messages}
              isDesktop={isDesktop}
              isLoadingMessages={isLoadingMessages}
              isSendingMessage={isSendingMessage}
              draftMessage={draftMessage}
              connectionStatus={messageStreamStatus}
              messageListRef={messageListRef}
              lastMessageRef={lastMessageRef}
              onMessageListScroll={handleMessageListScroll}
              onBack={() => setMobilePanel("contacts")}
              onDraftChange={setDraftMessage}
              onSendMessage={handleSendMessage}
              onReconnect={handleReconnectMessages}
            />
          )}
        </div>
      </div>
    </div>
  );
}
