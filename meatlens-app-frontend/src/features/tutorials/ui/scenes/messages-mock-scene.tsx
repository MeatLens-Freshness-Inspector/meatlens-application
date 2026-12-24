import React from "react";
import { ArrowLeft, RefreshCw, Search, Send, Shield } from "lucide-react";
import { tutorialFixtures } from "../../model/tutorial-fixtures";
import type { TutorialStepDefinition } from "../../model/inspection-tutorial";
import { MockHotspot } from "../mock-hotspot";
import { TutorialAppShell } from "../tutorial-app-shell";

interface MessagesMockSceneProps {
  step: TutorialStepDefinition;
  onAdvance: () => void;
}

export function MessagesMockScene({ step, onAdvance }: MessagesMockSceneProps) {
  const fixture = tutorialFixtures.messages;
  const isDirectory = step.id === "messages-directory";

  return (
    <TutorialAppShell
      activeTab="messages"
      title={isDirectory ? "Messages" : "Chat"}
      subtitle={isDirectory ? "Choose someone to message." : "Chat and send a message"}
    >
      <div className="flex flex-col gap-2.5 p-3">
        {isDirectory ? (
          /* Mirrors ContactsPanel */
          <section className="rounded-xl border border-border bg-card p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-1.5">
                <h2 className="text-xs font-semibold text-foreground">People you can message</h2>
                <span className="text-[10px] tabular-nums text-muted-foreground">1 person</span>
              </div>
              <span className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-input bg-background px-2 text-[9px] font-medium text-foreground">
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                Refresh contacts
              </span>
            </div>

            <div className="mt-2.5 flex h-9 items-center gap-2 rounded-lg border border-input bg-background px-2.5 text-[10px] text-muted-foreground">
              <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Find a person by name</span>
            </div>

            <div className="mt-2.5">
              <MockHotspot active onAdvance={onAdvance} label="Message" ariaLabel={step.hotspotLabel}>
                <div className="rounded-lg border border-primary/40 bg-primary/10 px-3 py-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-foreground">{fixture.contactLabel}</p>
                      <p className="text-[10px] text-muted-foreground">{fixture.contactRoleLabel}</p>
                    </div>
                    <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                  </div>
                  <p className="mt-1.5 text-[10px] text-muted-foreground">Start a conversation</p>
                  <div className="mt-1 flex items-center justify-end text-[10px]">
                    <span className="font-medium text-primary">Message</span>
                  </div>
                </div>
              </MockHotspot>
            </div>
          </section>
        ) : (
          /* Mirrors ThreadPanel */
          <>
            <section className="flex flex-col overflow-hidden rounded-xl border border-border bg-card">
              <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2.5">
                <div className="flex min-w-0 items-center gap-2">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-foreground">
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-foreground">
                      Chat with {fixture.contactLabel}
                    </p>
                    <p className="truncate text-[10px] text-muted-foreground">{fixture.contactRoleLabel}</p>
                  </div>
                </div>
                <span
                  role="status"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border bg-surface-elevated px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-fresh" aria-hidden="true" />
                  Connected
                </span>
              </div>

              <div className="flex min-h-[160px] items-center justify-center px-3 py-6 text-center">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-foreground">No messages yet</p>
                  <p className="text-[10px] text-muted-foreground">
                    Send the first message to start this thread.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 border-t border-border bg-card p-2.5">
                <div className="flex h-9 flex-1 items-center rounded-lg border border-input bg-background px-2.5 text-[10px] text-muted-foreground">
                  Type your message
                </div>
                <MockHotspot active onAdvance={onAdvance} label="Send" ariaLabel={step.hotspotLabel}>
                  <div className="flex h-9 items-center gap-1 rounded-lg bg-primary px-3 text-[10px] font-medium text-primary-foreground">
                    <Send className="h-3 w-3" aria-hidden="true" />
                    <span>Send</span>
                  </div>
                </MockHotspot>
              </div>
            </section>
            <p className="text-center text-[9px] text-muted-foreground">
              Connected · {fixture.messageCountLabel} · {fixture.offlineStatusLabel}
            </p>
          </>
        )}
      </div>
    </TutorialAppShell>
  );
}
