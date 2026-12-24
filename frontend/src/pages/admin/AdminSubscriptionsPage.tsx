import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatDate, formatINR } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/input';
import { PageHeader, SEOHead } from '@/components/common/Shared';

export function AdminSubscriptionsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [status, setStatus] = useState('');

  useEffect(() => {
    const qs = status ? `?status=${status}` : '';
    api.get(`/admin/subscriptions${qs}`).then((r) => setItems(r.data.items)).catch(() => {});
  }, [status]);

  return (
    <div className="space-y-5">
      <SEOHead title="Subscriptions — Super Admin" />
      <PageHeader
        title="Subscriptions"
        description="Track active plans, renewals, trials, and payment providers."
        actions={
          <Select className="w-40" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="trialing">Trialing</option>
            <option value="expired">Expired</option>
            <option value="cancelled">Cancelled</option>
          </Select>
        }
      />

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-surface/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3">Business</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Cycle</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Provider</th>
                <th className="px-4 py-3">Period End</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((s) => (
                <tr key={s._id}>
                  <td className="px-4 py-3 font-medium">
                    {s.businessId?.name || '—'}
                    {s.isDemo && <Badge variant="warning" className="ml-1.5">Demo</Badge>}
                  </td>
                  <td className="px-4 py-3"><Badge variant={s.planId?.slug === 'free' ? 'secondary' : 'primary'}>{s.planId?.name}</Badge></td>
                  <td className="px-4 py-3 capitalize">{s.billingCycle}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatINR(s.amount)}</td>
                  <td className="px-4 py-3"><Badge variant="outline">{s.paymentProvider}</Badge></td>
                  <td className="px-4 py-3 text-muted-foreground">{s.currentPeriodEnd ? formatDate(s.currentPeriodEnd) : 'Never'}</td>
                  <td className="px-4 py-3"><Badge variant={s.status === 'active' ? 'success' : 'warning'}>{s.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
