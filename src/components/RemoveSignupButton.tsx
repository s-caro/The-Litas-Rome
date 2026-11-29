'use client';
import { useTransition } from 'react';
import { removeSignup } from '@/app/(app)/admin/actions';
import { t } from '@messages/it';
export function RemoveSignupButton({ signupId, eventId }: { signupId: string; eventId: string }) {
  const [pending, start] = useTransition();
  return <button className="btn btn-line btn-sm" disabled={pending} onClick={() => confirm(`${t.admin.remove}?`) && start(() => removeSignup(signupId, eventId))}>{t.admin.remove}</button>;
}
