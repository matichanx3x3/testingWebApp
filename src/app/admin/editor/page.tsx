'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { AdminShell } from '@/components/admin/AdminShell';
import { PageEditor } from '@/components/editor/PageEditor';

function EditorWithParams() {
  const params = useSearchParams();
  return <PageEditor idParam={params.get('id')} slugParam={params.get('slug')} />;
}

export default function AdminEditorPage() {
  return (
    <AdminShell>
      <Suspense fallback={<div className="p-8 text-sm">Cargando editor...</div>}>
        <EditorWithParams />
      </Suspense>
    </AdminShell>
  );
}
