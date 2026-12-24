import React, { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { formatRelativeTime } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { PageHeader, SEOHead } from '@/components/common/Shared';

export function AdminSupportPage() {
  const { success, error } = useToast();
  const [tickets, setTickets] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const load = () => {
    const qs = statusFilter ? `?status=${statusFilter}` : '';
    api.get(`/admin/support${qs}`).then((r) => setTickets(r.data.tickets)).catch(() => {});
  };

  useEffect(() => { load(); }, [statusFilter]);

  const reply = async (id: string, status?: string) => {
    const msg = (replyDrafts[id] || '').trim() || (status === 'resolved' ? 'Issue marked as resolved.' : '');
    if (!msg) return;
    try {
      await api.post(`/admin/support/${id}/reply`, { message: msg, status });
      setReplyDrafts((p) => ({ ...p, [id]: '' }));
      success('Ticket updated');
      load();
    } catch (err: any) {
      error('Update failed', err?.message);
    }
  };

  return (
    <div className="space-y-5">
      <SEOHead title="Support Requests — Super Admin" />
      <PageHeader
        title="Support Requests"
        description="Respond to business owner tickets and public contact enquiries."
        actions={
          <Select className="w-40" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All tickets</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
          </Select>
        }
      />

      <div className="space-y-3">
        {tickets.map((t) => (
          <Card key={t._id}>
            <CardContent className="p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-muted-foreground">{t.ticketCode}</span>
                    <h3 className="text-sm font-semibold">{t.subject}</h3>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {t.contactName} ({t.contactEmail}) {t.businessId?.name ? `· ${t.businessId.name}` : ''} · {formatRelativeTime(t.createdAt)}
                  </p>
                </div>
                <Badge variant={t.status === 'resolved' ? 'success' : t.status === 'in_progress' ? 'primary' : 'warning'}>
                  {t.status.replace('_', ' ')}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{t.message}</p>

              {t.replies?.length > 0 && (
                <div className="space-y-1.5 rounded-lg bg-muted/40 p-3 text-xs">
                  {t.replies.map((r: any, i: number) => (
                    <div key={i}><strong>{r.authorName}:</strong> <span className="text-muted-foreground">{r.message}</span></div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <Input
                  placeholder="Write admin reply..."
                  className="h-8 text-xs flex-1 min-w-[200px]"
                  value={replyDrafts[t._id] || ''}
                  onChange={(e) => setReplyDrafts((p) => ({ ...p, [t._id]: e.target.value }))}
                />
                <Button size="sm" variant="primary" onClick={() => reply(t._id, 'in_progress')}>
                  <Send className="h-3 w-3" /> Reply
                </Button>
                {t.status !== 'resolved' && (
                  <Button size="sm" variant="outline" onClick={() => reply(t._id, 'resolved')}>
                    Mark Resolved
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
        {!tickets.length && (
          <p className="text-center text-xs text-muted-foreground py-8">No support requests found.</p>
        )}
      </div>
    </div>
  );
}
