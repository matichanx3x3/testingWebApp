import { AdminShell } from '@/components/admin/AdminShell';
import { PagesDashboard } from '@/components/admin/PagesDashboard';

export default function AdminDashboardPage() {
  return (
    <AdminShell>
      <PagesDashboard />
    </AdminShell>
  );
}
