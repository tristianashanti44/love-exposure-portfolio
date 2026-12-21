import { Suspense } from 'react';
import { connection } from 'next/server';
import { HeartCursor } from '@/components/public/heart-cursor';
import { PublicShell } from '@/components/public/public-nav';
import { getPublicHomepage } from '@/lib/portfolio/public-content';

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <><HeartCursor /><Suspense fallback={null}>
      <PublicLayoutContent>{children}</PublicLayoutContent>
    </Suspense></>
  );
}

async function PublicLayoutContent({ children }: { children: React.ReactNode }) {
  await connection();
  const homepage = await getPublicHomepage().catch(() => null);
  return <PublicShell worksVisible={homepage?.worksVisible ?? false}>{children}</PublicShell>;
}
