'use client';
/** A form bound to a Server Action, showing its error/success message. Works without JavaScript too. */
import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';

type State = { error?: string; ok?: string } | undefined;

export function ActionForm({ action, children, submit, className, hideOnOk }: {
  action: (s: State, fd: FormData) => Promise<State>; children: React.ReactNode; submit: string; className?: string; hideOnOk?: boolean;
}) {
  const [state, run] = useActionState(action, undefined);
  if (hideOnOk && state?.ok) return <p className="ok" role="status">{state.ok}</p>;
  return (
    <form action={run} className={className} noValidate={false}>
      {children}
      {state?.error && <p className="err" role="alert">{state.error}</p>}
      {state?.ok && <p className="ok" role="status">{state.ok}</p>}
      <Submit label={submit} />
    </form>
  );
}

export function Submit({ label, className = 'btn btn-red btn-block' }: { label: string; className?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending} aria-busy={pending}>{pending ? '…' : label}</button>;
}
