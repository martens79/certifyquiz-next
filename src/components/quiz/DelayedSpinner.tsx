'use client';
import { useEffect, useState } from 'react';

// Compare solo se l'attesa si prolunga: con una rete normale non si vede nulla.
export default function DelayedSpinner({ label, delayMs = 600 }: { label: string; delayMs?: number }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), delayMs);
    return () => clearTimeout(timer);
  }, [delayMs]);
  if (!visible) return null;
  return (
    <span
      role="status"
      aria-label={label}
      data-testid="answer-check-pending"
      className="ml-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent align-middle"
    />
  );
}
