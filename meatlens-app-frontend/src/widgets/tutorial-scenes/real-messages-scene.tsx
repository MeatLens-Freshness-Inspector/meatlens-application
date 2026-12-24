import React, { useRef } from "react";
import {
  ContactsPanel,
  MessagesHeader,
  ThreadPanel,
} from "@/widgets/messages";
import type { UserChatContact } from "@/entities/message";
import {
  MockHotspot,
  TutorialAppShell,
  tutorialFixtures,
  type TutorialStepDefinition,
} from "@/features/tutorials";

interface RealMessagesTutorialSceneProps {
  step: TutorialStepDefinition;
  onAdvance: () => void;
}

const SAMPLE_CONTACT: UserChatContact = {
  id: "tutorial-admin-1",
  full_name: tutorialFixtures.messages.contactLabel,
  email: null,
  inspector_code: null,
  location: tutorialFixtures.inspect.locationLabel,
  role: "admin",
  last_message_preview: null,
  last_message_at: null,
};

const noop = () => undefined;

export function RealMessagesTutorialScene({ step, onAdvance }: RealMessagesTutorialSceneProps) {
  const isDirectory = step.id === "messages-directory";
  const lastMessageRef = useRef<HTMLDivElement | null>(null);

  return (
    <TutorialAppShell
      activeTab="messages"
      title={isDirectory ? "Messages" : "Chat"}
      subtitle={isDirectory ? "Choose someone to message." : "Chat and send a message"}
      showPageHeader={false}
    >
      <div className="min-h-full space-y-4 bg-background px-4 pb-24 pt-5">
        {/* Exact real MessagesHeader */}
        <MessagesHeader />

        {isDirectory ? (
          /* Exact real ContactsPanel */
          <MockHotspot
            active
            onAdvance={onAdvance}
            label="Message"
            ariaLabel={step.hotspotLabel}
          >
            <ContactsPanel
              contacts={[SAMPLE_CONTACT]}
              selectedContactId={SAMPLE_CONTACT.id}
              contactSearch=""
              isAdmin={false}
              isLoadingContacts={false}
              onSearchChange={noop}
              onRefresh={noop}
              onSelectContact={noop}
            />
          </MockHotspot>
        ) : (
          /* Exact real ThreadPanel */
          <MockHotspot
            active
            onAdvance={onAdvance}
            label="Send"
            ariaLabel={step.hotspotLabel}
          >
            <ThreadPanel
              currentUserId="tutorial-user"
              selectedContact={SAMPLE_CONTACT}
              messages={[]}
              isDesktop={false}
              isLoadingMessages={false}
              isSendingMessage={false}
              draftMessage=""
              connectionStatus="connected"
              lastMessageRef={lastMessageRef}
              onBack={noop}
              onDraftChange={noop}
              onSendMessage={noop}
              onReconnect={noop}
            />
          </MockHotspot>
        )}
      </div>
    </TutorialAppShell>
  );
}
