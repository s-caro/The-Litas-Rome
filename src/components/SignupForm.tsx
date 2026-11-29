'use client';
/** Signup sheet: me, optional +1 with name, lunch for rides (also for the guest), notes. */
import { useActionState, useState } from 'react';
import { signup, cancelSignup } from '@/app/(app)/eventi/actions';
import { Submit } from './ActionForm';
import { t, fmt } from '@messages/it';

type Mine = { status: 'confirmed' | 'waitlist'; guest_name: string | null; lunch: boolean; guest_lunch: boolean; notes: string; position?: number } | null;

export function SignupForm({ eventId, isRide, mine, open, full }: { eventId: string; isRide: boolean; mine: Mine; open: boolean; full: boolean }) {
  const [state, run] = useActionState(signup, undefined);
  const [cState, runCancel] = useActionState(cancelSignup, undefined);

  if (!open) return (
    <div className="card pad">
      <h3>{t.signup.title}</h3>
      {mine ? <p style={{ marginTop: 6 }}>{mine.status === 'confirmed' ? t.signup.youAreIn : fmt(t.signup.youWait, { n: mine.position ?? '?' })}</p> : null}
      <p className="notice" style={{ marginTop: 8 }}>{t.event.deadlinePassed}</p>
    </div>
  );
  return (
    <div className="card pad" id="iscrizione">
      <h3>{t.signup.title}</h3>
      {mine && <p className="notice" style={{ margin: '8px 0' }}>{mine.status === 'confirmed' ? `✓ ${t.signup.youAreIn}` : fmt(t.signup.youWait, { n: mine.position ?? '?' })}</p>}
      {!mine && full && <p className="notice red" style={{ margin: '8px 0' }}>{t.event.full}</p>}
      {/* keyed by the saved signup: after saving, the fields show exactly what is stored */}
      <Fields key={JSON.stringify(mine)} run={run} eventId={eventId} isRide={isRide} mine={mine} state={state} />
      {mine && (
        <form action={runCancel} style={{ marginTop: 8 }}>
          <input type="hidden" name="event_id" value={eventId} />
          {cState?.error && <p className="err" role="alert">{cState.error}</p>}
          <Submit label={t.signup.cancel} className="btn btn-line btn-block" />
        </form>
      )}
    </div>
  );
}

function Fields({ run, eventId, isRide, mine, state }: { run: (fd: FormData) => void; eventId: string; isRide: boolean; mine: Mine; state: { ok?: string; error?: string } | undefined }) {
  const [plus, setPlus] = useState(!!mine?.guest_name);
  return (
    <form action={run} style={{ marginTop: 10 }}>
      <input type="hidden" name="event_id" value={eventId} />
      <label className="check"><input type="checkbox" name="plus_one" defaultChecked={!!mine?.guest_name} onChange={e => setPlus(e.target.checked)} /><span>{t.signup.plusOne}</span></label>
      {plus && <label className="f"><span>{t.signup.guestName}</span><input name="guest_name" defaultValue={mine?.guest_name ?? ''} required maxLength={80} autoComplete="off" /></label>}
      {isRide && <>
        <label className="check"><input type="checkbox" name="lunch" defaultChecked={mine?.lunch} /><span>{t.signup.lunch}</span></label>
        {plus && <label className="check"><input type="checkbox" name="guest_lunch" defaultChecked={mine?.guest_lunch} /><span>{t.signup.guestLunch}</span></label>}
      </>}
      <label className="f"><span>{t.signup.notes} ({t.common.optional})</span><input name="notes" defaultValue={mine?.notes ?? ''} maxLength={300} /></label>
      {state?.error && <p className="err" role="alert">{state.error}</p>}
      {state?.ok && <p className="ok" role="status">{state.ok}</p>}
      <Submit label={mine ? t.signup.update : t.signup.submit} />
    </form>
  );
}
