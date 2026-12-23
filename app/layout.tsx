import type { Metadata } from 'next';
import './globals.css';
import { Geist, Homemade_Apple, La_Belle_Aurore, Newsreader } from "next/font/google";
import { cn } from "@/lib/utils";

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' });
const newsreader = Newsreader({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  weight: ['400', '500', '600'],
  variable: '--font-editorial-serif',
});
const handTitle = Homemade_Apple({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-hand-title',
});
const handNote = La_Belle_Aurore({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-hand-note',
});

export const metadata: Metadata = { title: 'Love Exposure', description: 'Film, music videos, and multimedia work.' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={cn("font-sans", geist.variable, newsreader.variable, handTitle.variable, handNote.variable)}>
      <body>{children}</body>
    </html>
  );
}
