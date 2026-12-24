import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatNumber } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PageHeader, SEOHead } from '@/components/common/Shared';
import { ScanTrendChart, SimpleBarChart } from '@/components/charts/AnalyticsCharts';

export function AdminAnalyticsPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    api.get('/admin/analytics').then((r) => setData(r.data)).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <SEOHead title="Platform Analytics — Super Admin" />
      <PageHeader title="Platform Analytics" description="Aggregated 30-day scan and engagement trends across all tenants." />

      <Card>
        <CardHeader>
          <CardTitle>Daily Platform Scans & Profile Views</CardTitle>
          <CardDescription>Last 30 days across all businesses</CardDescription>
        </CardHeader>
        <CardContent>
          <ScanTrendChart data={data?.dailyTrend || []} height={280} />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardHeader><CardTitle>Top Businesses by QR Scans (30d)</CardTitle></CardHeader>
          <CardContent className="divide-y divide-border text-xs">
            {(data?.topBusinesses || []).map((b: any) => (
              <div key={b.slug} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-semibold">{b.businessName}</p>
                  <p className="text-[11px] text-muted-foreground">{b.category}</p>
                </div>
                <Badge variant="primary">{formatNumber(b.scans)} scans</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader><CardTitle>Device Distribution</CardTitle></CardHeader>
          <CardContent>
            <SimpleBarChart data={data?.devices || []} dataKey="count" nameKey="device" height={200} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
