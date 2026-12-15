import type { ReactNode } from 'react';

type Tone = 'info' | 'error' | 'success';

interface StatusMessageProps {
  tone: Tone;
  children: ReactNode;
}

export function StatusMessage({ tone, children }: StatusMessageProps) {
  return (
    <p
      className={`status status-${tone}`}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      {children}
    </p>
  );
}
