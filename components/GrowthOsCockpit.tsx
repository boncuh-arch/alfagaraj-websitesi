'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { LiveGrowthMetricsResponse } from '@/lib/growthGoogle';

interface GrowthOsCockpitProps {
  initialAuthenticated: boolean;
}

export default function GrowthOsCockpit({ initialAuthenticated }: GrowthOsCockpitProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [metrics, setMetrics] = useState<LiveGrowthMetricsResponse | null>(null);
  const [loadingMetrics, setLoadingMetrics] = useState(false);
  const [fetchError, setFetchError] = useState('');

  // Etkileşimli bütçe & net kâr simülatörü
  const [dailyBudget, setDailyBudget] = useState(250);
  const [estCpc, setEstCpc] = useState(18);
  const [convRate, setConvRate] = useState(18);
  const [avgProfit, setAvgProfit] = useState(1000);

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('alfa_web_growth_theme') : null;
    if (saved === 'light' || saved === 'dark') {
      setTheme(saved);
    }
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('alfa_web_growth_theme', next);
    }
  };

  const loadMetrics = useCallback(async () => {
    setLoadingMetrics(true);
    setFetchError('');
    try {
      const resp = await fetch('/api/growth-os/metrics?days=28', { cache: 'no-store' });
      if (resp.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!resp.ok) {
        throw new Error(`Sunucu hatası (${resp.status})`);
      }
      const data = (await resp.json()) as LiveGrowthMetricsResponse;
      setMetrics(data);
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : 'Veriler yüklenemedi.');
    } finally {
      setLoadingMetrics(false);
    }
  }, []);

  useEffect(() => {
    if (authenticated) {
      void loadMetrics();
    }
  }, [authenticated, loadMetrics]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const resp = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const json = (await resp.json()) as { ok?: boolean; error?: string };
      if (!resp.ok || !json.ok) {
        setAuthError(json.error || 'Şifre hatalı.');
        return;
      }
      setPassword('');
      setAuthenticated(true);
    } catch {
      setAuthError('Bağlantı hatası oluştu.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/auth', { method: 'DELETE' });
    setAuthenticated(false);
    setMetrics(null);
  };

  const sim = useMemo(() => {
    const safeBudget = Math.max(10, dailyBudget || 250);
    const safeCpc = Math.max(1, estCpc || 18);
    const safeConv = Math.max(1, Math.min(100, convRate || 18));
    const safeProfit = Math.max(50, avgProfit || 1000);
    const dailyClicks = safeBudget / safeCpc;
    const dailyLeads = dailyClicks * (safeConv / 100);
    const monthlySpend = safeBudget * 30.4;
    const monthlyJobs = dailyLeads * 0.5 * 30.4;
    const monthlyGross = monthlyJobs * safeProfit;
    const monthlyNet = monthlyGross - monthlySpend;
    const roi = monthlySpend > 0 ? monthlyGross / monthlySpend : 0;
    return {
      dailyClicks: dailyClicks.toFixed(1),
      dailyLeads: dailyLeads.toFixed(2),
      monthlyJobs: monthlyJobs.toFixed(1),
      monthlySpend: Math.round(monthlySpend),
      monthlyGross: Math.round(monthlyGross),
      monthlyNet: Math.round(monthlyNet),
      roi: roi.toFixed(1),
    };
  }, [dailyBudget, estCpc, convRate, avgProfit]);

  const isDark = theme === 'dark';
  const shellCls = isDark
    ? 'bg-slate-950 text-slate-100'
    : 'bg-slate-100 text-slate-900';
  const cardCls = isDark
    ? 'bg-slate-900/90 border border-slate-800 shadow-xl'
    : 'bg-white border border-slate-200 shadow-sm';
  const subCardCls = isDark
    ? 'bg-slate-800/70 border border-slate-700/70'
    : 'bg-slate-50 border border-slate-200';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-600';

  if (!authenticated) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 ${shellCls}`}>
        <form onSubmit={handleLogin} className={`w-full max-w-sm rounded-2xl p-6 space-y-4 ${cardCls}`}>
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              7/24 Korumalı Web Kokpit
            </span>
            <h1 className="text-xl font-bold mt-2">Alfa Garaj Growth OS</h1>
            <p className={`text-xs mt-1 ${mutedCls}`}>
              Canlı GA4, Search Console ve kampanya verilerini görmek için yönetim şifrenizi girin.
            </p>
          </div>
          <div>
            <label htmlFor="growth-pass" className={`block text-xs font-semibold mb-1 ${mutedCls}`}>
              Yönetim Şifresi
            </label>
            <input
              id="growth-pass"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className={`w-full rounded-lg px-3 py-2 text-sm outline-none border ${
                isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
              }`}
            />
          </div>
          {authError && (
            <div className="text-xs rounded-lg px-3 py-2 bg-rose-500/15 text-rose-400 border border-rose-500/30">
              {authError}
            </div>
          )}
          <button
            type="submit"
            disabled={authLoading}
            className="w-full rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-2.5 text-sm transition cursor-pointer"
          >
            {authLoading ? 'Doğrulanıyor...' : 'Kokpite Giriş Yap'}
          </button>
          <div className="text-center">
            <Link href="/" className={`text-xs underline ${mutedCls}`}>
              alfagaraj.net ana sayfasına dön
            </Link>
          </div>
        </form>
      </div>
    );
  }

  const ga4 = metrics?.ga4;
  const gsc = metrics?.gsc;
  const camp = metrics?.campaignSummary;

  const series = (ga4?.dailySeries || []).map((p, idx, arr) => {
    if (idx === arr.length - 1 && ga4?.realtime.available) {
      return {
        ...p,
        eventCount: Math.max(p.eventCount, ga4.realtime.totalEvents),
        sessions: Math.max(p.sessions, ga4.realtime.pageViews),
      };
    }
    return p;
  });

  const maxTrend = Math.max(4, ...series.map((d) => Math.max(d.eventCount, d.sessions)));
  const trendW = 420;
  const trendH = 145;
  const padL = 26;
  const padR = 12;
  const padT = 12;
  const padB = 22;
  const plotW = trendW - padL - padR;
  const plotH = trendH - padT - padB;
  const stepX = series.length > 1 ? plotW / (series.length - 1) : plotW;

  const evPts = series.map((d, i) => [
    padL + i * stepX,
    padT + plotH - (d.eventCount / maxTrend) * plotH,
  ]);
  const sesPts = series.map((d, i) => [
    padL + i * stepX,
    padT + plotH - (d.sessions / maxTrend) * plotH,
  ]);
  const toPath = (pts: number[][]) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const evLine = toPath(evPts);
  const sesLine = toPath(sesPts);
  const evArea =
    evPts.length > 0
      ? `${evLine} L${evPts[evPts.length - 1][0].toFixed(1)},${padT + plotH} L${evPts[0][0].toFixed(1)},${padT + plotH} Z`
      : '';

  const channels = [
    {
      label: 'WhatsApp Başlatma',
      color: '#10b981',
      val: Math.max(ga4?.conversions.whatsapp_click || 0, ga4?.realtime.conversions.whatsapp_click || 0),
    },
    {
      label: 'Telefon Arama',
      color: '#6366f1',
      val: Math.max(ga4?.conversions.tel_click || 0, ga4?.realtime.conversions.tel_click || 0),
    },
    {
      label: 'Harita Yol Tarifi',
      color: '#38bdf8',
      val: Math.max(ga4?.conversions.directions_click || 0, ga4?.realtime.conversions.directions_click || 0),
    },
    {
      label: 'Servis Fişi Sorgu',
      color: '#f59e0b',
      val: Math.max(
        ga4?.conversions.service_ticket_lookup || 0,
        ga4?.realtime.conversions.service_ticket_lookup || 0
      ),
    },
  ];
  const convTotal = channels.reduce((a, b) => a + b.val, 0);
  const maxConv = Math.max(1, ...channels.map((c) => c.val));

  const roiItems = [
    { label: 'Aylık Bütçe', val: sim.monthlySpend, color: '#f59e0b' },
    { label: 'Brüt İş Kârı', val: sim.monthlyGross, color: '#6366f1' },
    { label: 'Net Kâr', val: sim.monthlyNet, color: '#10b981' },
  ];
  const maxRoi = Math.max(1000, ...roiItems.map((i) => i.val));

  return (
    <div className={`min-h-screen lg:h-screen lg:overflow-hidden p-3 flex flex-col gap-2.5 ${shellCls}`}>
      {/* ÜST ÇUBUK */}
      <header className={`rounded-xl px-4 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0 ${cardCls}`}>
        <div className="flex items-center gap-2.5">
          <h1 className="text-base font-bold tracking-tight">Alfa Garaj Growth OS (7/24 Web)</h1>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            {camp?.status === 'ENABLED' ? `ETKİN · ₺${camp.dailyBudgetTry}/gün` : 'PAUSED'}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => void loadMetrics()}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${subCardCls}`}
          >
            {loadingMetrics ? 'Yenileniyor...' : 'Canlı Veriyi Yenile'}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${subCardCls}`}
          >
            {isDark ? '☀️ Açık Tema' : '🌙 Koyu Tema'}
          </button>
          <Link href="/yonetim" className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${subCardCls}`}>
            Mağaza Yönetimi
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30 cursor-pointer"
          >
            Çıkış
          </button>
        </div>
      </header>

      {fetchError && (
        <div className="rounded-lg px-3 py-2 text-xs bg-rose-500/15 text-rose-400 border border-rose-500/30 shrink-0">
          {fetchError}
        </div>
      )}

      {/* ÜST 5 KPI KARTI */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5 shrink-0">
        <div className={`rounded-xl p-3 ${cardCls}`}>
          <div className={`text-[11px] font-semibold flex justify-between ${mutedCls}`}>
            <span>Anlık GA4 (30 dk)</span>
            <span className="text-emerald-400">Canlı</span>
          </div>
          <div className="text-xl font-bold mt-1">{ga4?.realtime.totalEvents ?? 0} Olay</div>
          <div className={`text-[11px] mt-0.5 ${mutedCls}`}>
            {ga4?.realtime.available ? `${ga4.realtime.pageViews} sayfa görüntüleme` : 'Bağlanıyor'}
          </div>
        </div>

        <div className={`rounded-xl p-3 ${cardCls}`}>
          <div className={`text-[11px] font-semibold ${mutedCls}`}>Dönüşüm Sinyalleri</div>
          <div className="text-xl font-bold mt-1">{convTotal}</div>
          <div className={`text-[11px] mt-0.5 ${mutedCls}`}>Tel / WA / Yol Tarifi / Servis</div>
        </div>

        <div className={`rounded-xl p-3 ${cardCls}`}>
          <div className={`text-[11px] font-semibold ${mutedCls}`}>GA4 Özet (28 Gün)</div>
          <div className="text-xl font-bold mt-1">{ga4?.summary.activeUsers ?? 0} Kullanıcı</div>
          <div className={`text-[11px] mt-0.5 ${mutedCls}`}>
            {ga4?.summary.sessions ?? 0} oturum · {ga4?.summary.eventCount ?? 0} olay
          </div>
        </div>

        <div className={`rounded-xl p-3 ${cardCls}`}>
          <div className={`text-[11px] font-semibold ${mutedCls}`}>Search Console (28g)</div>
          <div className="text-xl font-bold mt-1">{gsc?.totalClicks ?? 0} Tık</div>
          <div className={`text-[11px] mt-0.5 ${mutedCls}`}>
            {gsc?.totalImpressions ?? 0} gösterim · {gsc?.rowCount ?? 0} sorgu
          </div>
        </div>

        <div className={`rounded-xl p-3 col-span-2 lg:col-span-1 ${cardCls}`}>
          <div className={`text-[11px] font-semibold flex justify-between ${mutedCls}`}>
            <span>Google Ads ({camp?.customerId || '569-909-0443'})</span>
            <span className="text-emerald-400">0 Politika</span>
          </div>
          <div className="text-xl font-bold mt-1">₺{camp?.dailyBudgetTry || 250} / gün</div>
          <div className={`text-[11px] mt-0.5 ${mutedCls}`}>
            {camp?.adGroupsCount || 3} Grup · {camp?.negativeKeywordsCount || 22} Negatif
          </div>
        </div>
      </div>

      {/* ANA 3 SÜTUNLU BENTO ALANI */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-2.5">
        {/* SOL SÜTUN: 14 Günlük Trend + Dönüşüm Kanalları */}
        <div className="lg:col-span-5 flex flex-col gap-2.5 min-h-0">
          <div className={`rounded-xl p-3 flex-1 flex flex-col min-h-0 ${cardCls}`}>
            <div className="flex items-center justify-between mb-1.5">
              <h2 className="text-xs font-bold">14 Günlük GA4 Olay &amp; Oturum Trendi</h2>
              <span className={`text-[11px] ${mutedCls}`}>Mor: Olay · Yeşil: Oturum</span>
            </div>
            <div className="flex-1 min-h-[120px] flex items-center">
              <svg viewBox={`0 0 ${trendW} ${trendH}`} className="w-full h-full">
                <defs>
                  <linearGradient id="webEvGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                {[0, 0.5, 1].map((frac) => {
                  const y = padT + plotH * (1 - frac);
                  return (
                    <g key={frac}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={trendW - padR}
                        y2={y}
                        stroke={isDark ? '#334155' : '#e2e8f0'}
                        strokeDasharray="3 3"
                      />
                      <text x={padL - 4} y={y + 3} textAnchor="end" fontSize="9" fill={isDark ? '#94a3b8' : '#64748b'}>
                        {Math.round(maxTrend * frac)}
                      </text>
                    </g>
                  );
                })}
                {evArea && <path d={evArea} fill="url(#webEvGrad)" />}
                {evLine && <path d={evLine} fill="none" stroke="#6366f1" strokeWidth="2.4" strokeLinecap="round" />}
                {sesLine && (
                  <path
                    d={sesLine}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                    strokeLinecap="round"
                  />
                )}
                {series.map((d, i) => {
                  if (i !== 0 && i !== series.length - 1 && i % 3 !== 0) return null;
                  return (
                    <text
                      key={d.date}
                      x={(padL + i * stepX).toFixed(1)}
                      y={trendH - 4}
                      textAnchor="middle"
                      fontSize="9"
                      fill={isDark ? '#94a3b8' : '#64748b'}
                    >
                      {d.label}
                    </text>
                  );
                })}
              </svg>
            </div>
          </div>

          <div className={`rounded-xl p-3 shrink-0 ${cardCls}`}>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xs font-bold">Canlı Dönüşüm Kanalları (GA4 569961274)</h2>
              <span className={`text-[11px] ${mutedCls}`}>{convTotal} Toplam</span>
            </div>
            <div className="space-y-2">
              {channels.map((ch) => (
                <div key={ch.label}>
                  <div className="flex justify-between text-[11px] mb-0.5">
                    <span>{ch.label}</span>
                    <strong>{ch.val}</strong>
                  </div>
                  <div className={`h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: ch.val > 0 ? `${Math.max(12, Math.round((ch.val / maxConv) * 100))}%` : '0%',
                        backgroundColor: ch.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ORTA SÜTUN: İnteraktif Bütçe & Kâr Simülatörü */}
        <div className={`lg:col-span-4 rounded-xl p-3 flex flex-col min-h-0 ${cardCls}`}>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xs font-bold">Gebze Bütçe &amp; Net Kâr Simülatörü</h2>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
              {sim.roi}x Getiri
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5 mb-2 shrink-0">
            <div>
              <label className={`block text-[10px] mb-0.5 ${mutedCls}`}>Bütçe</label>
              <input
                type="number"
                value={dailyBudget}
                onChange={(e) => setDailyBudget(Number(e.target.value))}
                className={`w-full rounded px-2 py-1 text-xs border ${subCardCls}`}
              />
            </div>
            <div>
              <label className={`block text-[10px] mb-0.5 ${mutedCls}`}>TBM</label>
              <input
                type="number"
                value={estCpc}
                onChange={(e) => setEstCpc(Number(e.target.value))}
                className={`w-full rounded px-2 py-1 text-xs border ${subCardCls}`}
              />
            </div>
            <div>
              <label className={`block text-[10px] mb-0.5 ${mutedCls}`}>Dön. %</label>
              <input
                type="number"
                value={convRate}
                onChange={(e) => setConvRate(Number(e.target.value))}
                className={`w-full rounded px-2 py-1 text-xs border ${subCardCls}`}
              />
            </div>
            <div>
              <label className={`block text-[10px] mb-0.5 ${mutedCls}`}>İş Kârı</label>
              <input
                type="number"
                value={avgProfit}
                onChange={(e) => setAvgProfit(Number(e.target.value))}
                className={`w-full rounded px-2 py-1 text-xs border ${subCardCls}`}
              />
            </div>
          </div>

          <div className="flex-1 min-h-[120px] flex items-center">
            <svg viewBox="0 0 300 148" className="w-full h-full">
              <line x1="16" y1="120" x2="284" y2="120" stroke={isDark ? '#334155' : '#e2e8f0'} />
              {roiItems.map((it, idx) => {
                const barW = 50;
                const x = 32 + idx * 88;
                const h = Math.max(8, Math.round((Math.max(0, it.val) / maxRoi) * 88));
                const y = 120 - h;
                return (
                  <g key={it.label}>
                    <rect x={x} y={y} width={barW} height={h} rx="7" fill={it.color} opacity="0.9" />
                    <text
                      x={x + barW / 2}
                      y={y - 6}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill={isDark ? '#f1f5f9' : '#0f172a'}
                    >
                      {it.val.toLocaleString('tr-TR')} ₺
                    </text>
                    <text x={x + barW / 2} y={136} textAnchor="middle" fontSize="9.5" fill={isDark ? '#94a3b8' : '#64748b'}>
                      {it.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="grid grid-cols-3 gap-1.5 mt-2 shrink-0 text-xs">
            <div className={`rounded-lg p-2 ${subCardCls}`}>
              <div className={`text-[10px] ${mutedCls}`}>Günlük Tık</div>
              <strong>{sim.dailyClicks}</strong>
            </div>
            <div className={`rounded-lg p-2 ${subCardCls}`}>
              <div className={`text-[10px] ${mutedCls}`}>Günlük Talep</div>
              <strong>{sim.dailyLeads}</strong>
            </div>
            <div className={`rounded-lg p-2 ${subCardCls}`}>
              <div className={`text-[10px] ${mutedCls}`}>Aylık İş</div>
              <strong>{sim.monthlyJobs}</strong>
            </div>
          </div>
        </div>

        {/* SAĞ SÜTUN: Search Console Sıralamaları + Sistem Özeti */}
        <div className="lg:col-span-3 flex flex-col gap-2.5 min-h-0">
          <div className={`rounded-xl p-3 flex-1 flex flex-col min-h-0 ${cardCls}`}>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xs font-bold">Google Arama Sıralamaları</h2>
              <span className={`text-[11px] ${mutedCls}`}>{gsc?.rowCount ?? 0} Sorgu</span>
            </div>
            <div className="flex-1 overflow-y-auto">
              {gsc?.rows && gsc.rows.length > 0 ? (
                <table className="w-full text-[11px]">
                  <thead>
                    <tr className={`text-left border-b ${isDark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                      <th className="py-1">Sorgu</th>
                      <th className="py-1 text-right">Göst.</th>
                      <th className="py-1 text-right">Sıra</th>
                    </tr>
                  </thead>
                  <tbody>
                    {gsc.rows.map((r) => (
                      <tr key={r.query} className={`border-b ${isDark ? 'border-slate-800/70' : 'border-slate-100'}`}>
                        <td className="py-1.5 pr-1 font-medium">{r.query}</td>
                        <td className="py-1.5 text-right">{r.impressions}</td>
                        <td className="py-1.5 text-right font-bold text-emerald-400">{r.position}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className={`text-xs ${mutedCls}`}>
                  {gsc?.error || 'Arama Console sorgu verileri bekleniyor.'}
                </div>
              )}
            </div>
          </div>

          <div className={`rounded-xl p-3 shrink-0 space-y-1.5 text-xs ${cardCls}`}>
            <div className="flex items-center justify-between">
              <h2 className="font-bold">Sistem &amp; Platform Özeti</h2>
              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-semibold">
                {camp?.gbpApiQuota || '300 QPM'}
              </span>
            </div>
            <div className={`rounded-lg p-2 text-[11px] ${subCardCls}`}>
              <div><strong>Aktif Kampanya:</strong> {camp?.campaignName}</div>
              <div className={`mt-0.5 ${mutedCls}`}>
                Konum: Yalnızca Alfa Garaj Gebze • 3/3 Reklam Uygun
              </div>
            </div>
            {ga4?.error && (
              <div className="text-[11px] text-amber-400">GA4 Notu: {ga4.error}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
