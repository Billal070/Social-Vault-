import React from 'react';

export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-12 sm:px-6 lg:px-8">
      <div className="h-8 w-56 animate-pulse rounded-lg bg-sv-surface-high" />
      <div className="h-4 w-96 max-w-full animate-pulse rounded bg-sv-surface-container" />
      <div className="grid grid-cols-1 gap-5 pt-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-64 animate-pulse rounded-xl border border-sv-outline-variant bg-sv-surface-container"
          />
        ))}
      </div>
    </main>
  );
}
