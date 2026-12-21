"use client";

export default function AdminError({ reset }: { reset: () => void }) {
  return <main><h1>Could not load this page</h1><button onClick={reset}>Try again</button></main>;
}
