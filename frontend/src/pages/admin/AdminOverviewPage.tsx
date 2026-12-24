import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Users, CreditCard, IndianRupee, UserPlus, Clock, QrCode, LifeBuoy } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate, formatINR, formatNumber } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge, Skeleton } from '@/components/ui/badge';
import { PageHeader, SEOHead } from '@/components/common/Shared';
import { SimpleBarChart } from '@/components/charts/AnalyticsCharts';

export function AdminOverviewPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/overview').then((r) => setData(r.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const k = data?.kpis;

  const cards = [
    { label: 'Total Businesses', value: formatNumber(k?.totalBusinesses ?? 0), sub: `${k?.activeBusinesses ?? 0} active`, icon: Building2 },
    { label: 'Total Users', value: formatNumber(k?.totalUsers ?? 0), sub: `${k?.newRegistrations ?? 0} new (30d)`, icon: Users },
    { label: 'Paid Subscriptions', value: formatNumber(k?.paidSubscriptions ?? 0), sub: `${k?.freeSubscriptions ?? 0} on Free`, icon: CreditCard },
    { label: 'Est. MRR', value: formatINR(k?.mrr ?? 0), sub: 'INR recurring', icon: IndianRupee },
    { label: 'Expiring (30d)', value: formatNumber(k?.expiringSoonCount ?? 0), sub: 'Need renewal follow-up', icon: Clock },
    { label: 'Platform QR Scans', value: formatNumber(k?.totalScans ?? 0), sub: `${formatNumber(k?.totalFeedback ?? 0)} feedback entries`, icon: QrCode },
    { label: 'New Signups (30d)', value: formatNumber(k?.newRegistrations ?? 0), sub: 'Businesses joined', icon: UserPlus },
    { label: 'Open Tickets', value: formatNumber(k?.openTickets ?? 0), sub: 'Support inbox', icon: LifeBuoy },
  ];

  return (
    <div className="space-y-6">
      <SEOHead title="Super Admin Overview — TAPRATE" />
      <PageHeader title="Platform Overview" description="Live multi-tenant metrics across all registered businesses." />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {cards.map((c) => (
          <Card key={c.label}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between text-muted-foreground mb-2">
                <span className="text-[11px] font-medium">{c.label}</span>
                <c.icon className="h-3.5 w-3.5" />
              </div>
              {loading ? <Skeleton className="h-7 w-20" /> : <p className="text-2xl font-semibold tabular-nums">{c.value}</p>}
              <p className="mt-1 text-[11px] text-muted-foreground">{c.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Businesses by Category</CardTitle>
            <CardDescription>Adoption across local business verticals in India</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-[240px]" /> : (
              <SimpleBarChart
                data={data?.categoryDistribution || []}
                dataKey="count"
                nameKey="category"
                height={240}
                tickFormatter={(v) => String(v).split('&')[0].trim().split(' ')[0]}
              />
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle>Recent Registrations</CardTitle>
              <CardDescription>Newest workspaces</CardDescription>
            </div>
            <Link to="/admin/businesses" className="text-xs font-medium text-primary hover:underline">View all</Link>
          </CardHeader>
          <CardContent className="divide-y divide-border">
            {(data?.recentBusinesses || []).map((b: any) => (
              <div key={b._id} className="flex items-center justify-between py-2.5 gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{b.name}</p>
                  <p className="text-[11px] text-muted-foreground truncate">{b.category} · {b.location?.city || 'India'}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {b.isDemo && <Badge variant="warning">Demo</Badge>}
                  <Badge variant={b.isActive ? 'success' : 'destructive'}>{b.isActive ? 'Active' : 'Disabled'}</Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {(data?.expiringSoon || []).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Subscription Expirations (Next 30 Days)</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border text-xs">
            {data.expiringSoon.map((s: any) => (
              <div key={s._id} className="flex items-center justify-between py-2.5">
                <span className="font-medium">{s.businessId?.name}</span>
                <div className="flex items-center gap-3">
                  <Badge variant="outline">{s.planId?.name}</Badge>
                  <span className="text-muted-foreground">{formatDate(s.currentPeriodEnd)}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
