'use client';

import { buildSampleSpreadsheetXml } from '@/lib/marketplace-logic';
import type { DeliveryFile } from '@/types';

export function triggerSampleXlsxDownload(file: DeliveryFile): void {
  const xml = buildSampleSpreadsheetXml(file.orderId, file.sampleRows);
  const blob = new Blob([xml], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
