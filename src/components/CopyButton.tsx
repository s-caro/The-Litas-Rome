'use client';
import { useState } from 'react';
import { t } from '@messages/it';
export function CopyButton({ text, label, className = 'btn btn-ghost' }: { text: string; label: string; className?: string }) {
  const [done, setDone] = useState(false);
  return <button className={className} onClick={async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1800); } catch {} }}>{done ? t.event.copied : label}</button>;
}
export function PrintButton({ label }: { label: string }) {
  return <button className="btn btn-ghost" onClick={() => window.print()}>{label}</button>;
}
