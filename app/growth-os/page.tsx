import GrowthOsCockpit from '@/components/GrowthOsCockpit';
import { isAdminAuthenticated } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

export default async function GrowthOsPage() {
  const authed = await isAdminAuthenticated();
  return <GrowthOsCockpit initialAuthenticated={authed} />;
}
