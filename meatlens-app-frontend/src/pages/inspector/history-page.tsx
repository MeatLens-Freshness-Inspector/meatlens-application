import {
  HistoryHeader,
  HistoryMoreOptions,
  InspectionTimelineSection,
  DocumentationPhotoSection,
} from "@/widgets/history";
import { InspectionDetailSheet } from "@/widgets/inspection-history/ui/inspection-detail-sheet";
import { useHistory } from "@/widgets/history/model/use-history";

const HistoryPage = () => {
  const {
    isLoading,
    isExportingDetailedPdf,
    exportProgress,
    activeFilter,
    searchText,
    selectedReportDay,
    selectedInspection,
    totalInspections,
    filteredInspections,
    hasValidReportDay,
    formattedReportDayLabel,
    selectedDayInspections,
    selectedDayAverageConfidence,
    pagedInspections,
    totalPages,
    safePage,
    classificationCounts,
    monthlyCounts,
    setCurrentPage,
    updateSearchText,
    updateReportDay,
    updateActiveFilter,
    selectInspection,
    setSelectedInspection,
    handleExportDetailedPdf,
    documentationPhotos,
    pendingDocumentationPhotos,
  } = useHistory();

  return (
    <div className="min-h-screen overflow-x-hidden bg-background pb-24">
      <div className="mx-auto w-full max-w-5xl min-w-0 px-4 pt-5">
        <HistoryHeader
          totalInspections={totalInspections}
        />

        <div className="mt-4 min-w-0 space-y-4">
          <InspectionTimelineSection
            activeFilter={activeFilter}
            filteredCount={filteredInspections.length}
            isLoading={isLoading}
            pagedInspections={pagedInspections}
            safePage={safePage}
            searchText={searchText}
            totalPages={totalPages}
            onActiveFilterChange={updateActiveFilter}
            onInspectionSelect={selectInspection}
            onNextPage={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
            onPreviousPage={() => setCurrentPage((page) => Math.max(1, page - 1))}
            onSearchTextChange={updateSearchText}
          />
          <DocumentationPhotoSection
            photos={documentationPhotos}
            pendingPhotos={pendingDocumentationPhotos}
          />
          <HistoryMoreOptions
            classificationCounts={classificationCounts}
            exportProgress={exportProgress}
            formattedReportDayLabel={formattedReportDayLabel}
            hasValidReportDay={hasValidReportDay}
            isExportingDetailedPdf={isExportingDetailedPdf}
            monthlyCounts={monthlyCounts}
            selectedDayAverageConfidence={selectedDayAverageConfidence}
            selectedDayCount={selectedDayInspections.length}
            selectedReportDay={selectedReportDay}
            totalInspections={totalInspections}
            onExportDetailedPdf={handleExportDetailedPdf}
            onReportDayChange={updateReportDay}
          />
        </div>
      </div>

      <InspectionDetailSheet
        inspection={selectedInspection}
        open={selectedInspection !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedInspection(null);
          }
        }}
      />
    </div>
  );
};

export default HistoryPage;
