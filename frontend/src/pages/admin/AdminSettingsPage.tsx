import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { api } from '@/lib/api';
import { formatRelativeTime } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PageHeader, SEOHead } from '@/components/common/Shared';

export function AdminSettingsPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    api.get('/admin/settings').then((r) => setData(r.data)).catch(() => {});
  }, []);

  const integ = data?.integrations;

  return (
    <div className="space-y-6">
      <SEOHead title="Platform Settings — Super Admin" />
      <PageHeader title="Platform Settings & Audit Logs" description="Environment integration health and immutable security audit trail." />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Database', ok: integ?.database?.readyState === 1, note: integ?.database?.usingInMemory ? 'Embedded Dev MongoDB' : 'MongoDB Atlas' },
          { label: 'ImageKit Media', ok: Boolean(integ?.imagekitConfigured), note: integ?.imagekitConfigured ? 'Configured' : 'Env keys pending' },
          { label: 'Razorpay Billing', ok: Boolean(integ?.razorpayConfigured), note: integ?.razorpayConfigured ? 'Live / Keys set' : 'Dev Test Mode' },
          { label: 'Nodemailer SMTP', ok: Boolean(integ?.smtpConfigured), note: integ?.smtpConfigured ? 'Configured' : 'Dev Console Log' },
        ].map((i) => (
          <Card key={i.label}>
            <CardContent className="p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">{i.label}</span>
                <Badge variant={i.ok ? 'success' : 'warning'}>{i.ok ? 'Active' : 'Unset'}</Badge>
              </div>
              <p className="text-[11px] text-muted-foreground">{i.note}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Security & Admin Audit Log</CardTitle>
          <CardDescription>Tracks admin inspections, plan updates, account status changes, and auth events.</CardDescription>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-y border-border bg-surface/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5">Actor</th>
                <th className="px-4 py-2.5">Target Business</th>
                <th className="px-4 py-2.5">Reason</th>
                <th className="px-4 py-2.5 text-right">When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(data?.auditLogs || []).map((log: any) => (
                <tr key={log._id}>
                  <td className="px-4 py-2.5 font-mono text-[11px] font-medium">{log.action}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{log.actorId?.email || log.actorRole}</td>
                  <td className="px-4 py-2.5">{log.businessId?.name || '—'}</td>
                  <td className="px-4 py-2.5 text-muted-foreground truncate max-w-[200px]">{log.reason || '—'}</td>
                  <td className="px-4 py-2.5 text-right text-muted-foreground">{formatRelativeTime(log.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
