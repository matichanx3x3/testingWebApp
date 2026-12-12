import { revalidatePath } from 'next/cache';

export function revalidatePublicSite(slugs: string[] = []): void {
  try {
    revalidatePath('/', 'layout');
    for (const slug of slugs) {
      revalidatePath(slug ? `/${slug}` : '/');
    }
  } catch {
    // Ignorar fuera del contexto de servidor de Next.js (ej. tests unitarios en Vitest)
  }
}
