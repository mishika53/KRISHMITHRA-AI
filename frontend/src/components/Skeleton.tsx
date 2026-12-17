import React from "react";

export const CardSkeleton: React.FC<{ count?: number }> = ({ count = 3 }) => (
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {Array.from({ length: count }).map((_, idx) => (
      <div key={idx} className="h-40 animate-pulse rounded-2xl border border-forest-100 bg-white p-5">
        <div className="mb-3 h-4 w-1/3 rounded bg-forest-100" />
        <div className="mb-2 h-6 w-2/3 rounded bg-gray-200" />
        <div className="h-4 w-full rounded bg-gray-100" />
      </div>
    ))}
  </div>
);
