import React from "react";
import { Braces, ShieldCheck } from "lucide-react";
import { API_BASE_URL } from "@/shared/api/base-url";
import { ApiDocsCategoryNav } from "./category-nav";
import { ApiDocsHistoryPanel } from "./history-panel";
import { ApiDocsRequestPanel } from "./request-panel";
import { ApiDocsResponsePanel } from "./response-panel";
import { useApiDocs } from "../../model/use-api-docs";

export function ApiDocsSection() {
  const apiDocs = useApiDocs();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Braces className="h-5 w-5 shrink-0 text-primary" />
          <div className="min-w-0">
            <p className="text-base font-semibold leading-tight text-foreground">API Docs</p>
            <p className="text-xs text-muted-foreground">Authenticated endpoint reference and request workbench.</p>
          </div>
        </div>
        <div className="flex max-w-full items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-fresh" />
          <span className="truncate" title={API_BASE_URL}>{API_BASE_URL}</span>
          <span className="shrink-0 border-l border-border pl-2 text-foreground tabular-nums">{apiDocs.operations.length} routes</span>
        </div>
      </div>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(16rem,20rem)_minmax(0,1fr)]">
        <aside className="api-docs-category-rail min-w-0 overflow-hidden rounded-xl border border-border bg-card xl:max-h-[calc(100vh-14rem)] xl:overflow-y-auto">
          <ApiDocsCategoryNav
            categories={apiDocs.categories}
            operations={apiDocs.operations}
            selectedOperationId={apiDocs.selectedOperation.id}
            onSelectOperation={apiDocs.selectOperation}
          />
        </aside>

        <div className="min-w-0 space-y-4">
          <ApiDocsRequestPanel
            operation={apiDocs.selectedOperation}
            editorValues={apiDocs.editorValues}
            isSending={apiDocs.isSending}
            executionError={apiDocs.executionError}
            pendingDeleteConfirmation={apiDocs.pendingDeleteConfirmation}
            onParameterChange={apiDocs.setParameterValue}
            onHeaderChange={apiDocs.setHeaderValue}
            onRemoveHeader={apiDocs.removeHeader}
            onBodyChange={apiDocs.setBodyValue}
            onFileChange={apiDocs.setFileValue}
            onReset={apiDocs.reset}
            onSend={() => { void apiDocs.send(); }}
            onConfirmDelete={() => { void apiDocs.confirmDelete(); }}
            onCancelDelete={apiDocs.cancelDelete}
          />
          <ApiDocsResponsePanel
            response={apiDocs.response}
            isSending={apiDocs.isSending}
            executionError={apiDocs.executionError}
            curlCommand={apiDocs.curlCommand}
          />
          <ApiDocsHistoryPanel
            entries={apiDocs.history}
            onReplay={apiDocs.replay}
            onClear={apiDocs.clearHistory}
          />
        </div>
      </div>
    </div>
  );
}
