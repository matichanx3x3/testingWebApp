'use client';

import { useRouter } from 'next/navigation';
import { AdminLoginView } from '@/components/admin/AdminLoginView';

export default function AdminLoginPage() {
  const router = useRouter();
  return <AdminLoginView onSuccess={() => router.push('/admin')} />;
}
