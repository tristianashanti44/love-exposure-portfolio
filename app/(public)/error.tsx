"use client";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) { return <main className="detail"><h1>Unable to load this page</h1><button onClick={reset}>Try again</button></main>; }
