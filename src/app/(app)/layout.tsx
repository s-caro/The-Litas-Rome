import { requireMember } from '@/lib/auth';
import { Shell } from '@/components/Shell';

/** Every page in this group requires an active member (checked on the server). */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await requireMember();
  return <Shell profile={me.profile}>{children}</Shell>;
}
