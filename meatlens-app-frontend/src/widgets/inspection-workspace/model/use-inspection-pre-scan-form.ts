import { useCallback, useState } from "react";
import { createEmptyPreScanForm, type InspectionPreScanForm } from "@/entities/inspection";

export function useInspectionPreScanForm() {
  const [preScanForm, setPreScanForm] = useState<InspectionPreScanForm>(() => createEmptyPreScanForm());

  const handlePreScanFieldChange = useCallback(
    (field: keyof InspectionPreScanForm, value: string) => {
      setPreScanForm((current) => ({
        ...current,
        [field]: value,
      }));
    },
    [],
  );

  const resetPreScanForm = useCallback(() => {
    setPreScanForm(createEmptyPreScanForm());
  }, []);

  return { handlePreScanFieldChange, preScanForm, resetPreScanForm };
}
