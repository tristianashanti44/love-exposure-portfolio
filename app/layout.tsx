import type { Metadata } from 'next';
import './globals.css';
import { Geist, Newsreader } from "next/font/google";
import { cn } from "@/lib/utils";

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' });
const newsreader = Newsreader({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  weight: ['400', '500', '600'],
  variable: '--font-editorial-serif',
});

export const metadata: Metadata = { title: 'Love Exposure', description: 'Film, music videos, and multimedia work.' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={cn("font-sans", geist.variable, newsreader.variable)}><body>{children}</body></html>;
}
