import {
  Loader2,
  ShieldCheck,
} from "lucide-react";
import AdminDashboardDialogs from "./admin-dashboard-dialogs";
import AdminDashboardSummary from "./admin-dashboard-summary";
import { useAdminDashboard } from "../model/use-admin-dashboard";
import type { AdminDashboardTabKey } from "../model/types";
import AccessCodesTab from "./desktop-access-codes-tab";
import DeveloperTab from "./desktop-developer-tab";
import DisputesTab from "./disputes-tab";
import InspectionsTab from "./desktop-inspections-tab";
import LogsTab from "./desktop-logs-tab";
import MarketsTab from "./desktop-markets-tab";
import OverviewTab from "./desktop-overview-tab";
import ReportsTab from "./desktop-reports-tab";
import UsersTab from "./desktop-users-tab";

function renderDesktopTab(
  activeTab: AdminDashboardTabKey,
  dashboard: ReturnType<typeof useAdminDashboard>,
) {
  switch (activeTab) {
    case "overview":
      return <OverviewTab dashboard={dashboard} />;
    case "users":
      return <UsersTab dashboard={dashboard} />;
    case "inspections":
      return <InspectionsTab dashboard={dashboard} />;
    case "disputes":
      return <DisputesTab dashboard={dashboard} />;
    case "codes":
      return <AccessCodesTab dashboard={dashboard} />;
    case "markets":
      return <MarketsTab dashboard={dashboard} />;
    case "reports":
      return <ReportsTab dashboard={dashboard} />;
    case "logs":
      return <LogsTab dashboard={dashboard} />;
    case "developer":
      return <DeveloperTab dashboard={dashboard} />;
  }
}

export default function AdminDashboardDesktopPage() {
  const dashboard = useAdminDashboard();

  if (dashboard.loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const {
    tabs,
    activeTab,
    activeTabConfig,
    setActiveTab,
  } = dashboard;
  const ActiveTabIcon = activeTabConfig.icon;

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-background pb-16">
      <div className="flex flex-1 overflow-hidden">
        <aside className="w-60 flex-shrink-0 border-r border-border bg-card">
          <div className="flex h-14 items-center gap-2.5 border-b border-border px-4">
            <ShieldCheck className="h-5 w-5 shrink-0 text-primary" />
            <div className="min-w-0">
              <span className="block text-sm font-semibold leading-tight text-foreground">
                MeatLens
              </span>
              <span className="block text-[11px] text-muted-foreground">
                Admin workspace
              </span>
            </div>
          </div>
          <nav className="flex flex-col gap-0.5 p-2.5">
            {tabs.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                  activeTab === key
                    ? "bg-primary/12 font-medium text-primary"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </aside>

        <div className="flex flex-1 flex-col overflow-hidden">
          <header className="flex h-14 flex-shrink-0 items-center justify-between border-b border-border bg-card px-6">
            <div className="flex items-center gap-2">
              <ActiveTabIcon className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-semibold text-foreground">
                {activeTabConfig.label}
              </span>
            </div>
          </header>

          <main className="flex-1 overflow-auto p-6 pb-20">
            <div className="mx-auto w-full max-w-6xl min-w-0 space-y-5">
              <AdminDashboardSummary dashboard={dashboard} />

              <div className="space-y-4">
                {renderDesktopTab(activeTab, dashboard)}
              </div>
            </div>
          </main>
        </div>
      </div>

      <AdminDashboardDialogs dashboard={dashboard} />
    </div>
  );
}
