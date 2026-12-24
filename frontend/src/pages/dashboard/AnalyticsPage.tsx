import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { formatNumber } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge, Skeleton } from '@/components/ui/badge';
import { PageHeader, SEOHead } from '@/components/common/Shared';
import { ScanTrendChart, SimpleBarChart } from '@/components/charts/AnalyticsCharts';

interface DetailedAnalytics {
  range: { from: string; to: string; granularity: string; isCappedByPlan: boolean; maxRetentionDays: number };
  series: Array<Record<string, any>>;
  channels: Array<{ eventType: string; label: string; count: number }>;
  devices: Array<{ device: string; count: number }>;
  qrPerformance: Array<{
    id: string;
    name: string;
    locationLabel: string;
    code: string;
    status: string;
    scans: number;
    uniqueScans: number;
    feedback: number;
    googleClicks: number;
    whatsappClicks: number;
  }>;
  ratings: Array<{ rating: string; stars: number; count: number }>;
}

export function AnalyticsPage() {
  const [range, setRange] = useState<'7d' | '30d' | '90d'>('30d');
  const [granularity, setGranularity] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [data, setData] = useState<DetailedAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get<{ data: DetailedAnalytics }>(`/analytics/detailed?range=${range}&granularity=${granularity}`)
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [range, granularity]);

  return (
    <div className="space-y-6">
      <SEOHead title="Analytics — TAPRATE" />
      <PageHeader
        title="Business Analytics"
        description="Privacy-conscious engagement metrics using rotating hashed sessions and deduplicated events."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-border bg-card p-0.5">
              {(['7d', '30d', '90d'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium ${range === r ? 'bg-foreground text-background' : 'text-muted-foreground'}`}
                >
                  {r.toUpperCase()}
                </button>
              ))}
            </div>
            <div className="inline-flex rounded-lg border border-border bg-card p-0.5">
              {(['daily', 'weekly', 'monthly'] as const).map((g) => (
                <button
                  key={g}
                  onClick={() => setGranularity(g)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize ${granularity === g ? 'bg-primary text-white' : 'text-muted-foreground'}`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        }
      />

      {data?.range.isCappedByPlan && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <span>Your current plan retains up to {data.range.maxRetentionDays} days of detailed analytics.</span>
          <Link to="/dashboard/subscription" className="font-semibold underline">Upgrade for 30–90 days</Link>
        </div>
      )}

      {/* Trend Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Scans & Profile Views Trend ({granularity})</CardTitle>
          <CardDescription>Aggregated directly from MongoDB analytics events</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? <Skeleton className="h-[280px] w-full" /> : <ScanTrendChart data={data?.series || []} xKey="period" height={280} />}
        </CardContent>
      </Card>

      {/* Channel + Devices + Ratings */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Engagement Breakdown</CardTitle>
            <CardDescription>Actions taken after scanning or visiting your profile</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-[220px]" /> : (
              <SimpleBarChart
                data={data?.channels || []}
                dataKey="count"
                nameKey="label"
                height={220}
                tickFormatter={(v) => String(v).replace(' Clicks', '').replace(' Submitted', '').replace('Google Review CTA', 'Google')}
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Device Mix</CardTitle>
            <CardDescription>Mobile-first visitor split</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-2">
            {(data?.devices || []).map((d) => {
              const total = (data?.devices || []).reduce((acc, x) => acc + x.count, 0) || 1;
              const pct = Math.round((d.count / total) * 100);
              return (
                <div key={d.device} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="capitalize font-medium">{d.device}</span>
                    <span className="tabular-nums text-muted-foreground">{formatNumber(d.count)} ({pct}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
            {!loading && !data?.devices.length && <p className="text-xs text-muted-foreground">No device records yet.</p>}
          </CardContent>
        </Card>
      </div>

      {/* QR Performance Table */}
      <Card>
        <CardHeader>
          <CardTitle>QR-wise Performance</CardTitle>
          <CardDescription>Compare placements to optimize counter positioning</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-y border-border bg-surface/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="px-5 py-3">QR Name</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Scans</th>
                <th className="px-5 py-3 text-right">Unique</th>
                <th className="px-5 py-3 text-right">WhatsApp</th>
                <th className="px-5 py-3 text-right">Google Review CTA</th>
                <th className="px-5 py-3 text-right">Feedback</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {(data?.qrPerformance || []).map((row) => (
                <tr key={row.id} className="hover:bg-muted/40">
                  <td className="px-5 py-3">
                    <p className="font-semibold text-foreground">{row.name}</p>
                    <p className="text-[11px] text-muted-foreground">{row.locationLabel || row.code}</p>
                  </td>
                  <td className="px-5 py-3">
                    <Badge variant={row.status === 'active' ? 'success' : 'secondary'}>{row.status}</Badge>
                  </td>
                  <td className="px-5 py-3 text-right font-semibold tabular-nums">{formatNumber(row.scans)}</td>
                  <td className="px-5 py-3 text-right tabular-nums text-muted-foreground">{formatNumber(row.uniqueScans)}</td>
                  <td className="px-5 py-3 text-right tabular-nums">{formatNumber(row.whatsappClicks)}</td>
                  <td className="px-5 py-3 text-right tabular-nums">{formatNumber(row.googleClicks)}</td>
                  <td className="px-5 py-3 text-right tabular-nums">{formatNumber(row.feedback)}</td>
                </tr>
              ))}
              {!loading && !data?.qrPerformance.length && (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-xs text-muted-foreground">
                    No QR activity recorded in this period.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
