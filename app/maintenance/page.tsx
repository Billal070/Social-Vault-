import React from 'react';
import type { Metadata } from 'next';
import { MaintenanceNotice } from '@/components/maintenance/maintenance-notice';

export const metadata: Metadata = {
  title: 'Maintenance',
  description: 'Social Vault is temporarily unavailable for scheduled maintenance.',
  robots: { index: false, follow: false },
};

export default function MaintenancePage() {
  return <MaintenanceNotice />;
}
