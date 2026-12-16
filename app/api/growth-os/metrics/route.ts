import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/adminAuth';
import { fetchLiveGrowthMetrics } from '@/lib/growthGoogle';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json(
      { error: 'Yetkisiz erişim. Lütfen giriş yapın.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const rawDays = req.nextUrl.searchParams.get('days');
  const parsedDays = rawDays ? Number(rawDays) : 28;
  const days = Number.isFinite(parsedDays) ? Math.max(1, Math.min(365, parsedDays)) : 28;

  const data = await fetchLiveGrowthMetrics(days);
  return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
}
