import React from 'react';

interface WindowStatusBadgeProps {
  children: React.ReactNode;
  className?: string;
}

export function WindowStatusBadge({
  children,
  className = '',
}: WindowStatusBadgeProps) {
  return (
    <span
      className={`inline-block px-2.5 py-0.5 rounded-md bg-sky-500 text-white text-xs font-semibold tabular-nums ${className}`}
    >
      {children}
    </span>
  );
}
