import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  QrCode,
  Eye,
  MessageCircle,
  Phone,
  Star,
  MessageSquareText,
  ArrowUpRight,
  ExternalLink,
  Plus,
  Smartphone,
  TrendingUp,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { formatNumber, formatRelativeTime } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge, Skeleton, EmptyState } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PageHeader, StarRating, SEOHead } from '@/components/common/Shared';
import { ScanTrendChart } from '@/components/charts/AnalyticsCharts';
import { AnimatedCounter, StaggerGroup, StaggerItem } from '@/components/motion/MotionPrimitives';
import type { FeedbackItem } from '@/lib/types';

interface OverviewData {
  range: { effectiveDays: number; isCappedByPlan: boolean; maxRetentionDays: number };
  kpis: {
    qrScans: number;
    profileViews: number;
    uniqueSessions: number;
    whatsappClicks: number;
    phoneClicks: number;
    instagramClicks: number;
    googleReviewClicks: number;
    feedbackCount: number;
    avgRating: number;
    weeklyScans: number;
    weeklyGrowthPct: number;
  };
  trend: Array<Record<string, any>>;
  recentFeedback: FeedbackItem[];
  topQrs: Array<{ _id: string; name: string; locationLabel: string; code: string; status: string; scanCount: number; lastScannedAt: string | null }>;
  plan: { name: string; slug: string };
}

export function OverviewPage() {
  const { business } = useAuth();
  const [range, setRange] = useState<'7d' | '30d'>('30d');
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get<{ data: OverviewData }>(`/analytics/overview?range=${range}`)
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [range]);

  const kpis = data?.kpis;

  const metricCards = [
    { label: 'Total QR Scans', value: kpis?.qrScans ?? 0, icon: QrCode, hint: `${kpis?.uniqueSessions ?? 0} unique visitors` },
    { label: 'Profile Visitors', value: kpis?.profileViews ?? 0, icon: Eye, hint: `Last ${data?.range.effectiveDays ?? 30} days` },
    { label: 'WhatsApp Clicks', value: kpis?.whatsappClicks ?? 0, icon: MessageCircle, hint: 'Direct customer chats' },
    { label: 'Phone Clicks', value: kpis?.phoneClicks ?? 0, icon: Phone, hint: 'Tap-to-call actions' },
    { label: 'Google Review Clicks', value: kpis?.googleReviewClicks ?? 0, icon: Star, hint: 'Independent CTA' },
    { label: 'Feedback Received', value: kpis?.feedbackCount ?? 0, icon: MessageSquareText, hint: kpis?.avgRating ? `Avg ${kpis.avgRating} / 5★` : 'No ratings yet' },
  ];

  return (
    <div>
      <SEOHead title="Dashboard Overview — TAPRATE" />
      <PageHeader
        title={`Overview${business ? ` · ${business.name}` : ''}`}
        description="Real-time engagement metrics from your smart QR codes and digital business profile."
        actions={
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-border bg-card p-0.5 shadow-card">
              {(['7d', '30d'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-all ${
                    range === r ? 'bg-foreground text-background shadow-sm' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {r === '7d' ? '7 days' : '30 days'}
                </button>
              ))}
            </div>
            <Link to="/dashboard/qr">
              <Button size="sm" variant="primary">
                <Plus className="h-3.5 w-3.5" />
                New QR
              </Button>
            </Link>
          </div>
        }
      />

      {data?.range.isCappedByPlan && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <span>Your {data.plan.name} plan displays up to {data.range.maxRetentionDays} days of analytics history.</span>
          <Link to="/dashboard/subscription" className="font-semibold underline">Upgrade plan</Link>
        </div>
      )}

      {/* 6 KPI Cards with staggered entrance & animated counters */}
      <StaggerGroup className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-6" stagger={0.04}>
        {metricCards.map((m) => (
          <StaggerItem key={m.label}>
            <Card className="h-full hover:-translate-y-0.5 hover:shadow-elevated hover:border-foreground/15 transition-all duration-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-between text-muted-foreground mb-2">
                  <span className="text-[11px] font-medium leading-tight">{m.label}</span>
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-surface text-muted-foreground">
                    <m.icon className="h-3.5 w-3.5 shrink-0" />
                  </span>
                </div>
                {loading ? (
                  <Skeleton className="h-7 w-16 my-1" />
                ) : (
                  <p className="text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                    <AnimatedCounter value={m.value} duration={0.45} />
                  </p>
                )}
                <p className="mt-1 text-[11px] text-muted-foreground truncate">{m.hint}</p>
              </CardContent>
            </Card>
          </StaggerItem>
        ))}
      </StaggerGroup>

      {/* Main Chart + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-6">
        <Card className="lg:col-span-8 shadow-card">
          <CardHeader className="flex-row items-start justify-between space-y-0 pb-2">
            <div>
              <CardTitle>QR Scan & Profile Activity</CardTitle>
              <CardDescription className="mt-1">Daily activity over the last {data?.range.effectiveDays ?? 30} days</CardDescription>
            </div>
            {!loading && kpis && (
              <Badge variant={kpis.weeklyGrowthPct >= 0 ? 'success' : 'warning'}>
                <TrendingUp className="h-3 w-3" />
                {kpis.weeklyGrowthPct >= 0 ? `+${kpis.weeklyGrowthPct}%` : `${kpis.weeklyGrowthPct}%`} vs prev week
              </Badge>
            )}
          </CardHeader>
          <CardContent className="pt-2">
            {loading ? (
              <Skeleton className="h-[260px] w-full" />
            ) : (
              <ScanTrendChart data={data?.trend || []} height={260} />
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-4 flex flex-col shadow-card">
          <CardHeader className="pb-3">
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Manage your live profile & QR codes</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 flex-1">
            {business?.slug && (
              <a
                href={`/b/${business.slug}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-xl border border-border bg-surface/60 px-3.5 py-2.5 text-xs font-medium hover:bg-muted transition-colors"
              >
                <span className="flex items-center gap-2">
                  <ExternalLink className="h-3.5 w-3.5 text-primary" />
                  Open Public Profile
                </span>
                <span className="font-mono text-[10px] text-muted-foreground">/b/{business.slug}</span>
              </a>
            )}
            <Link
              to="/dashboard/profile"
              className="flex items-center justify-between rounded-xl border border-border px-3.5 py-2.5 text-xs font-medium hover:bg-muted/70 transition-colors"
            >
              <span className="flex items-center gap-2">
                <Smartphone className="h-3.5 w-3.5 text-muted-foreground" />
                Customize Profile Design
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
            </Link>
            <Link
              to="/dashboard/qr"
              className="flex items-center justify-between rounded-xl border border-border px-3.5 py-2.5 text-xs font-medium hover:bg-muted/70 transition-colors"
            >
              <span className="flex items-center gap-2">
                <QrCode className="h-3.5 w-3.5 text-muted-foreground" />
                Download Printable QR Stand
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
            </Link>
            <Link
              to="/dashboard/feedback"
              className="flex items-center justify-between rounded-xl border border-border px-3.5 py-2.5 text-xs font-medium hover:bg-muted/70 transition-colors"
            >
              <span className="flex items-center gap-2">
                <MessageSquareText className="h-3.5 w-3.5 text-muted-foreground" />
                Review Customer Feedback
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
            </Link>

            <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs">
              <span className="text-muted-foreground">This week’s QR scans</span>
              <span className="font-semibold tabular-nums">{formatNumber(kpis?.weeklyScans ?? 0)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-5 shadow-card">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle>Top QR Codes</CardTitle>
              <CardDescription>Total cumulative scans by placement</CardDescription>
            </div>
            <Link to="/dashboard/qr" className="text-xs font-medium text-primary hover:underline">
              Manage
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2.5">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : !data?.topQrs?.length ? (
              <EmptyState
                icon={QrCode}
                title="No QR codes yet"
                description="Create your first smart QR code to start tracking scans."
              />
            ) : (
              <div className="divide-y divide-border">
                {data.topQrs.map((qr) => (
                  <div key={qr._id} className="flex items-center justify-between py-2.5 gap-3 hover:bg-surface/40 -mx-2 px-2 rounded-lg transition-colors">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">{qr.name}</p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {qr.locationLabel || qr.code} · {formatRelativeTime(qr.lastScannedAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={qr.status === 'active' ? 'success' : 'secondary'}>{qr.status}</Badge>
                      <span className="text-sm font-semibold tabular-nums w-12 text-right">
                        {formatNumber(qr.scanCount)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-7 shadow-card">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle>Recent Feedback</CardTitle>
              <CardDescription>Private submissions from your customers</CardDescription>
            </div>
            <Link to="/dashboard/feedback" className="text-xs font-medium text-primary hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2.5">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : !data?.recentFeedback?.length ? (
              <EmptyState
                icon={MessageSquareText}
                title="No feedback yet"
                description="Share your QR code at reception or checkout to begin collecting genuine customer feedback."
              />
            ) : (
              <div className="divide-y divide-border">
                {data.recentFeedback.map((fb) => (
                  <div key={fb._id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <StarRating value={fb.rating} readonly size="sm" />
                        <span className="text-xs font-medium text-foreground">
                          {fb.customerName || 'Anonymous customer'}
                        </span>
                      </div>
                      <span className="text-[11px] text-muted-foreground">{formatRelativeTime(fb.createdAt)}</span>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {fb.message || 'Customer left a star rating without a written note.'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
