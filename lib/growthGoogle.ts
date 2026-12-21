interface CachedToken {
  accessToken: string;
  expiresAtMs: number;
}

let cachedToken: CachedToken | null = null;

export interface Ga4DailyPoint {
  date: string;
  label: string;
  activeUsers: number;
  sessions: number;
  eventCount: number;
}

export interface GscQueryRow {
  query: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface LiveGrowthMetricsResponse {
  generatedAt: string;
  days: number;
  ga4: {
    ready: boolean;
    propertyId: string;
    summary: {
      activeUsers: number;
      sessions: number;
      eventCount: number;
    };
    conversions: {
      tel_click: number;
      whatsapp_click: number;
      directions_click: number;
      service_ticket_lookup: number;
    };
    dailySeries: Ga4DailyPoint[];
    realtime: {
      available: boolean;
      totalEvents: number;
      pageViews: number;
      conversions: {
        tel_click: number;
        whatsapp_click: number;
        directions_click: number;
        service_ticket_lookup: number;
      };
    };
    error?: string;
  };
  gsc: {
    ready: boolean;
    siteUrl: string;
    rowCount: number;
    totalClicks: number;
    totalImpressions: number;
    rows: GscQueryRow[];
    error?: string;
  };
  campaignSummary: {
    customerId: string;
    campaignId: string;
    campaignName: string;
    status: string;
    dailyBudgetTry: number;
    adGroupsCount: number;
    negativeKeywordsCount: number;
    policyIssues: number;
    gbpApiQuota: string;
  };
}

export async function getGoogleAccessToken(): Promise<string> {
  const now = Date.now();
  if (cachedToken && cachedToken.expiresAtMs > now + 60_000) {
    return cachedToken.accessToken;
  }

  const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID?.trim() || '';
  const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET?.trim() || '';
  const refreshToken = process.env.GOOGLE_OAUTH_REFRESH_TOKEN?.trim() || '';

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error('Google OAuth sunucu ortam değişkenleri eksik.');
  }

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
  });

  const resp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
    cache: 'no-store',
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`OAuth token yenilenemedi (${resp.status}): ${errText.slice(0, 180)}`);
  }

  const data = (await resp.json()) as { access_token?: string; expires_in?: number };
  if (!data.access_token) {
    throw new Error('OAuth yanıtında access_token bulunamadı.');
  }

  cachedToken = {
    accessToken: data.access_token,
    expiresAtMs: now + Math.max(120, Number(data.expires_in || 3600)) * 1000,
  };
  return data.access_token;
}

async function runGa4Report(
  propertyId: string,
  accessToken: string,
  payload: Record<string, unknown>
): Promise<{
  rows?: Array<{
    dimensionValues?: Array<{ value?: string }>;
    metricValues?: Array<{ value?: string }>;
  }>;
}> {
  const resp = await fetch(
    `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      cache: 'no-store',
    }
  );
  if (!resp.ok) {
    const txt = await resp.text();
    throw new Error(`GA4 hatası (${resp.status}): ${txt.slice(0, 180)}`);
  }
  return resp.json();
}

function build14DaySeries(
  rawRows: Array<{
    dimensionValues?: Array<{ value?: string }>;
    metricValues?: Array<{ value?: string }>;
  }>
): Ga4DailyPoint[] {
  const byIso = new Map<string, { activeUsers: number; sessions: number; eventCount: number }>();
  for (const row of rawRows) {
    const rawDate = row.dimensionValues?.[0]?.value || '';
    if (/^\d{8}$/.test(rawDate)) {
      const iso = `${rawDate.slice(0, 4)}-${rawDate.slice(4, 6)}-${rawDate.slice(6, 8)}`;
      byIso.set(iso, {
        activeUsers: Number(row.metricValues?.[0]?.value || 0),
        sessions: Number(row.metricValues?.[1]?.value || 0),
        eventCount: Number(row.metricValues?.[2]?.value || 0),
      });
    }
  }

  const today = new Date();
  const points: Ga4DailyPoint[] = [];
  for (let offset = 13; offset >= 0; offset -= 1) {
    const d = new Date(today.getTime() - offset * 86_400_000);
    const iso = d.toISOString().slice(0, 10);
    const label = `${iso.slice(8, 10)}.${iso.slice(5, 7)}`;
    const m = byIso.get(iso) || { activeUsers: 0, sessions: 0, eventCount: 0 };
    points.push({ date: iso, label, ...m });
  }
  return points;
}

async function fetchGa4Bundle(propertyId: string, accessToken: string, days: number) {
  const dateRange = [{ startDate: `${days}daysAgo`, endDate: 'today' }];
  const [totalsRes, eventsRes, dailyRes, rtRes] = await Promise.all([
    runGa4Report(propertyId, accessToken, {
      dateRanges: dateRange,
      metrics: [{ name: 'activeUsers' }, { name: 'sessions' }, { name: 'eventCount' }],
    }),
    runGa4Report(propertyId, accessToken, {
      dateRanges: dateRange,
      dimensions: [{ name: 'eventName' }],
      metrics: [{ name: 'eventCount' }],
      limit: 25,
    }),
    runGa4Report(propertyId, accessToken, {
      dateRanges: [{ startDate: '13daysAgo', endDate: 'today' }],
      dimensions: [{ name: 'date' }],
      metrics: [{ name: 'activeUsers' }, { name: 'sessions' }, { name: 'eventCount' }],
    }),
    fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runRealtimeReport`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        dimensions: [{ name: 'eventName' }],
        metrics: [{ name: 'eventCount' }],
      }),
      cache: 'no-store',
    }).catch(() => null),
  ]);

  const totalMetrics = totalsRes.rows?.[0]?.metricValues || [];
  const summary = {
    activeUsers: Number(totalMetrics[0]?.value || 0),
    sessions: Number(totalMetrics[1]?.value || 0),
    eventCount: Number(totalMetrics[2]?.value || 0),
  };

  const eventMap = new Map<string, number>();
  for (const row of eventsRes.rows || []) {
    const name = row.dimensionValues?.[0]?.value || '';
    const val = Number(row.metricValues?.[0]?.value || 0);
    if (name) eventMap.set(name, val);
  }

  let realtime = {
    available: false,
    totalEvents: 0,
    pageViews: 0,
    conversions: {
      tel_click: 0,
      whatsapp_click: 0,
      directions_click: 0,
      service_ticket_lookup: 0,
    },
  };

  if (rtRes && rtRes.ok) {
    const rtJson = (await rtRes.json()) as {
      rows?: Array<{
        dimensionValues?: Array<{ value?: string }>;
        metricValues?: Array<{ value?: string }>;
      }>;
    };
    const rtMap = new Map<string, number>();
    let totalEvents = 0;
    for (const row of rtJson.rows || []) {
      const name = row.dimensionValues?.[0]?.value || '';
      const count = Number(row.metricValues?.[0]?.value || 0);
      totalEvents += count;
      if (name) rtMap.set(name, count);
    }
    realtime = {
      available: true,
      totalEvents,
      pageViews: rtMap.get('page_view') || 0,
      conversions: {
        tel_click: rtMap.get('tel_click') || 0,
        whatsapp_click: rtMap.get('whatsapp_click') || 0,
        directions_click: rtMap.get('directions_click') || 0,
        service_ticket_lookup: rtMap.get('service_ticket_lookup') || 0,
      },
    };
  }

  return {
    ready: true,
    propertyId,
    summary,
    conversions: {
      tel_click: eventMap.get('tel_click') || 0,
      whatsapp_click: eventMap.get('whatsapp_click') || 0,
      directions_click: eventMap.get('directions_click') || 0,
      service_ticket_lookup: eventMap.get('service_ticket_lookup') || 0,
    },
    dailySeries: build14DaySeries(dailyRes.rows || []),
    realtime,
  };
}

async function fetchSearchConsoleBundle(siteUrl: string, accessToken: string, days: number) {
  const endDate = new Date();
  const startDate = new Date(endDate.getTime() - days * 86_400_000);
  const encodedSite = encodeURIComponent(siteUrl);

  const resp = await fetch(
    `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodedSite}/searchAnalytics/query`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        startDate: startDate.toISOString().slice(0, 10),
        endDate: endDate.toISOString().slice(0, 10),
        dimensions: ['query'],
        rowLimit: 25,
      }),
      cache: 'no-store',
    }
  );

  if (!resp.ok) {
    const txt = await resp.text();
    throw new Error(`Search Console hatası (${resp.status}): ${txt.slice(0, 180)}`);
  }

  const data = (await resp.json()) as {
    rows?: Array<{
      keys?: string[];
      clicks?: number;
      impressions?: number;
      ctr?: number;
      position?: number;
    }>;
  };

  const rows: GscQueryRow[] = (data.rows || []).map((r) => ({
    query: r.keys?.[0] || '',
    clicks: Number(r.clicks || 0),
    impressions: Number(r.impressions || 0),
    ctr: Number((Number(r.ctr || 0) * 100).toFixed(2)),
    position: Number(Number(r.position || 0).toFixed(1)),
  }));

  return {
    ready: true,
    siteUrl,
    rowCount: rows.length,
    totalClicks: rows.reduce((acc, r) => acc + r.clicks, 0),
    totalImpressions: rows.reduce((acc, r) => acc + r.impressions, 0),
    rows,
  };
}

export async function fetchLiveGrowthMetrics(days = 28): Promise<LiveGrowthMetricsResponse> {
  const safeDays = Math.max(1, Math.min(365, Math.round(days)));
  const propertyId = process.env.GA4_PROPERTY_ID?.trim() || '569961274';
  const siteUrl = process.env.GSC_SITE_URL?.trim() || 'https://alfagaraj.net/';

  const campaignSummary = {
    customerId: '569-909-0443',
    campaignId: '24632690768',
    campaignName: 'Alfa Garaj Gebze - Servis, Parça & Scooter (Arama)',
    status: 'ENABLED',
    dailyBudgetTry: 250,
    adGroupsCount: 4,
    negativeKeywordsCount: 23,
    policyIssues: 0,
    gbpApiQuota: '300 QPM Onaylı',
  };

  let accessToken = '';
  try {
    accessToken = await getGoogleAccessToken();
  } catch (err) {
    const message = err instanceof Error ? err.message : 'OAuth belirteci alınamadı.';
    return {
      generatedAt: new Date().toISOString(),
      days: safeDays,
      ga4: {
        ready: false,
        propertyId,
        summary: { activeUsers: 0, sessions: 0, eventCount: 0 },
        conversions: { tel_click: 0, whatsapp_click: 0, directions_click: 0, service_ticket_lookup: 0 },
        dailySeries: build14DaySeries([]),
        realtime: {
          available: false,
          totalEvents: 0,
          pageViews: 0,
          conversions: { tel_click: 0, whatsapp_click: 0, directions_click: 0, service_ticket_lookup: 0 },
        },
        error: message,
      },
      gsc: {
        ready: false,
        siteUrl,
        rowCount: 0,
        totalClicks: 0,
        totalImpressions: 0,
        rows: [],
        error: message,
      },
      campaignSummary,
    };
  }

  const [ga4Res, gscRes] = await Promise.allSettled([
    fetchGa4Bundle(propertyId, accessToken, safeDays),
    fetchSearchConsoleBundle(siteUrl, accessToken, safeDays),
  ]);

  const ga4: LiveGrowthMetricsResponse['ga4'] =
    ga4Res.status === 'fulfilled'
      ? ga4Res.value
      : {
          ready: false,
          propertyId,
          summary: { activeUsers: 0, sessions: 0, eventCount: 0 },
          conversions: { tel_click: 0, whatsapp_click: 0, directions_click: 0, service_ticket_lookup: 0 },
          dailySeries: build14DaySeries([]),
          realtime: {
            available: false,
            totalEvents: 0,
            pageViews: 0,
            conversions: { tel_click: 0, whatsapp_click: 0, directions_click: 0, service_ticket_lookup: 0 },
          },
          error: ga4Res.reason instanceof Error ? ga4Res.reason.message : 'GA4 hatası',
        };

  const gsc: LiveGrowthMetricsResponse['gsc'] =
    gscRes.status === 'fulfilled'
      ? gscRes.value
      : {
          ready: false,
          siteUrl,
          rowCount: 0,
          totalClicks: 0,
          totalImpressions: 0,
          rows: [],
          error: gscRes.reason instanceof Error ? gscRes.reason.message : 'Search Console hatası',
        };

  return {
    generatedAt: new Date().toISOString(),
    days: safeDays,
    ga4,
    gsc,
    campaignSummary,
  };
}
