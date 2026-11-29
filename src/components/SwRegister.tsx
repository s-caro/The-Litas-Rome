'use client';
import { useEffect } from 'react';
/** Registers the service worker (installable app + offline reading of the last loaded pages). */
export function SwRegister() {
  useEffect(() => {
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);
  return null;
}
