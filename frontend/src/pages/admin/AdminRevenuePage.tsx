import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatDate, formatINR } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PageHeader, SEOHead } from '@/components/common/Shared';

export function AdminRevenuePage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    api.get('/admin/revenue').then((r) => setData(r.data)).catch(() => {});
  }, []);

  const s = data?.summary;

  return (
    <div className="space-y-6">
      <SEOHead title="Revenue — Super Admin" />
      <PageHeader title="Revenue" description="Recurring revenue and payment records across Razorpay and dev test mode." />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Estimated MRR', value: formatINR(s?.mrr ?? 0) },
          { label: 'Annualized Run Rate (ARR)', value: formatINR(s?.arr ?? 0) },
          { label: 'Verified Razorpay Revenue', value: formatINR(s?.totalCollectedRazorpay ?? 0) },
          { label: 'Test Mode Records (Non-Cash)', value: formatINR(s?.testModeCollected ?? 0) },
        ].map((k) => (
          <Card key={k.label}>
            <CardContent className="p-4">
              <p className="text-[11px] text-muted-foreground">{k.label}</p>
              <p className="mt-1.5 text-2xl font-semibold tabular-nums">{k.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle>Recent Payment Ledger</CardTitle></CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-y border-border bg-surface/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3">Business</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Cycle</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Provider</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(data?.recentPayments || []).map((p: any, i: number) => (
                <tr key={i}>
                  <td className="px-4 py-3 font-medium">{p.businessName}</td>
                  <td className="px-4 py-3">{p.planName}</td>
                  <td className="px-4 py-3 capitalize">{p.billingCycle}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatINR(p.amount)}</td>
                  <td className="px-4 py-3">
                    <Badge variant={p.provider === 'test_mode' ? 'warning' : 'success'}>{p.provider}</Badge>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDate(p.paidAt)}</td>
                </tr>
              ))}
              {!data?.recentPayments?.length && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">No payments recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
