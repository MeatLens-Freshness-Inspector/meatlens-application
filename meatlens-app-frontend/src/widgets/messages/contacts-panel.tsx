import { Loader2, MessageSquare, RefreshCw, Search, Shield, UserRound } from "lucide-react";
import { Button } from "@/shared/ui";
import type { UserChatContact } from "@/entities/message";
import { formatContactName, formatTimestamp } from "@/features/messaging/lib/formatters";

type ContactsPanelProps = {
  contacts: UserChatContact[];
  selectedContactId: string | null;
  contactSearch: string;
  isAdmin: boolean;
  isLoadingContacts: boolean;
  onSearchChange: (value: string) => void;
  onRefresh: () => void | Promise<void>;
  onSelectContact: (contactId: string) => void;
};

export function ContactsPanel({
  contacts,
  selectedContactId,
  contactSearch,
  isAdmin,
  isLoadingContacts,
  onSearchChange,
  onRefresh,
  onSelectContact,
}: ContactsPanelProps) {
  return (
    <section className="min-w-0 rounded-xl border border-border bg-card p-4 lg:flex lg:max-h-[calc(100dvh-16rem)] lg:min-h-[520px] lg:flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h2 className="text-sm font-semibold text-foreground">People you can message</h2>
          <span className="text-xs text-muted-foreground tabular-nums">
            {contacts.length} {contacts.length === 1 ? "person" : "people"}
          </span>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 rounded-lg px-2.5 text-xs"
          onClick={() => void onRefresh()}
          disabled={isLoadingContacts}
          aria-label="Refresh contacts"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoadingContacts ? "animate-spin" : ""}`} />
          <span>Refresh contacts</span>
        </Button>
      </div>

      <div className="mt-3 flex h-10 items-center gap-2 rounded-lg border border-input bg-background px-3 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-1">
        <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
        <input
          value={contactSearch}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Find a person by name"
          aria-label="Find a person by name"
          className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>

      <div className="mt-3 space-y-1.5 overflow-y-auto pr-1 lg:min-h-0 lg:flex-1">
        {isLoadingContacts ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading contacts...
          </div>
        ) : contacts.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-surface-elevated py-14 text-muted-foreground">
            <MessageSquare className="mb-2.5 h-8 w-8" />
            <p className="text-sm font-medium text-foreground">No contacts found</p>
            <p className="mt-1 text-xs">
              {isAdmin
                ? "No user accounts are available for chat."
                : "No admins are currently available for chat."}
            </p>
          </div>
        ) : (
          contacts.map((contact) => {
            const isSelected = selectedContactId === contact.id;

            return (
              <button
                key={contact.id}
                type="button"
                onClick={() => onSelectContact(contact.id)}
                className={`w-full rounded-lg border px-3 py-2.5 text-left transition-colors ${
                  isSelected
                    ? "border-primary/40 bg-primary/10"
                    : "border-transparent bg-transparent hover:bg-surface-elevated"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {formatContactName(contact)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {contact.role === "admin" ? "Admin" : "User"}
                    </p>
                  </div>
                  {contact.role === "admin" ? (
                    <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  ) : (
                    <UserRound className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  )}
                </div>
                <p className="mt-1.5 line-clamp-1 text-xs text-muted-foreground">
                  {contact.last_message_preview ?? "Start a conversation"}
                </p>
                <div className="mt-1.5 flex items-center justify-between text-[11px]">
                  <span className="text-muted-foreground">{formatTimestamp(contact.last_message_at)}</span>
                  <span className="font-medium text-primary">Message</span>
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}
