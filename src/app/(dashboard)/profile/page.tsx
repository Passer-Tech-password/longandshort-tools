import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { ProfileView } from './profile-view';

export const metadata: Metadata = { title: 'Profile' };

export default function ProfilePage() {
  return (
    <>
      <PageHeader title="Profile" subtitle="Account, preferences and risk limits" />
      <div className="container-app py-4">
        <ProfileView />
      </div>
    </>
  );
}
