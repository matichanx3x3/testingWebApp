import React from 'react';
import { AdminProvider } from '@/components/admin/AdminProvider';

export default function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <AdminProvider>{children}</AdminProvider>;
}
