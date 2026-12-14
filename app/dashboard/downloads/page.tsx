import { redirect } from 'next/navigation';

/**
 * Download History is redundant: delivery files are listed with their order.
 * Old bookmarks land on Order History instead.
 */
export default function DashboardDownloadsPage() {
  redirect('/orders');
}
