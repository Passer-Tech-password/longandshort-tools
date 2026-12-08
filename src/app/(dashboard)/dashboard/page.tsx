import type { Metadata } from 'next';
import { DashboardHome } from './dashboard-home';

export const metadata: Metadata = { title: 'Home' };

export default function DashboardPage() {
  return <DashboardHome />;
}
