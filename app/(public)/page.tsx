import { Suspense } from 'react';
import { connection } from 'next/server';
import { HomeView } from '@/components/public/home-view';
import { getPublicHomepage } from '@/lib/portfolio/public-content';

export default function Home() {
  return <Suspense fallback={null}><HomepageContent /></Suspense>;
}

async function HomepageContent() {
  await connection();
  const homepage = await getPublicHomepage();
  return <HomeView content={homepage} />;
}
