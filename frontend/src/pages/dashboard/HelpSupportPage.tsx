import React, { useEffect, useState } from 'react';
import { LifeBuoy, Send, Plus } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { formatRelativeTime } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge, EmptyState } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Textarea, Label, Select } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { PageHeader, SEOHead } from '@/components/common/Shared';

interface Ticket {
  _id: string;
  ticketCode: string;
  subject: string;
  category: string;
  status: string;
  message: string;
  replies: Array<{ _id?: string; authorName: string; authorRole: string; message: string; createdAt: string }>;
  createdAt: string;
}

export function HelpSupportPage() {
  const { success, error } = useToast();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ subject: '', category: 'General', priority: 'medium', message: '' });
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    api.get<{ data: { tickets: Ticket[] } }>('/support').then((r) => setTickets(r.data.tickets)).catch(() => {});
  };

  useEffect(() => { load(); }, []);

  const createTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/support', form);
      success('Support request submitted');
      setForm({ subject: '', category: 'General', priority: 'medium', message: '' });
      setModalOpen(false);
      load();
    } catch (err: any) {
      error('Could not submit ticket', err?.message);
    } finally {
      setSubmitting(false);
    }
  };

  const sendReply = async (id: string) => {
    const msg = (replyDrafts[id] || '').trim();
    if (!msg) return;
    try {
      await api.post(`/support/${id}/reply`, { message: msg });
      setReplyDrafts((p) => ({ ...p, [id]: '' }));
      success('Reply added');
      load();
    } catch (err: any) {
      error('Reply failed', err?.message);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <SEOHead title="Help & Support — TAPRATE" />
      <PageHeader
        title="Help & Support"
        description="Get quick help with QR printing, Google Review setup, or billing."
        actions={
          <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> New Ticket
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { title: 'Google Review Link', desc: 'Open Google Business Profile → Ask for reviews → Copy short link and paste under My Business.' },
          { title: 'Printing QR Stands', desc: 'Download SVG or click "Stand" inside QR Management for a clean A5 portrait print layout.' },
          { title: 'No Review Gating', desc: 'Google requires showing public review access to every customer regardless of their rating.' },
        ].map((tip) => (
          <Card key={tip.title}>
            <CardHeader className="pb-2"><CardTitle className="text-xs">{tip.title}</CardTitle></CardHeader>
            <CardContent><CardDescription>{tip.desc}</CardDescription></CardContent>
          </Card>
        ))}
      </div>

      {tickets.length === 0 ? (
        <EmptyState
          icon={LifeBuoy}
          title="No support tickets"
          description="Need assistance setting up your profile or QR codes? Create a ticket and our team will reply here."
        />
      ) : (
        <div className="space-y-3">
          {tickets.map((t) => (
            <Card key={t._id}>
              <CardContent className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-muted-foreground">{t.ticketCode}</span>
                      <h3 className="text-sm font-semibold">{t.subject}</h3>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{t.category} · {formatRelativeTime(t.createdAt)}</p>
                  </div>
                  <Badge variant={t.status === 'resolved' ? 'success' : t.status === 'in_progress' ? 'primary' : 'warning'}>
                    {t.status.replace('_', ' ')}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{t.message}</p>

                {t.replies?.length > 0 && (
                  <div className="space-y-2 rounded-lg bg-muted/40 border border-border p-3">
                    {t.replies.map((r, i) => (
                      <div key={r._id || i} className="text-xs">
                        <span className="font-semibold text-foreground">{r.authorName}</span>
                        {r.authorRole === 'super_admin' && <Badge variant="primary" className="ml-1.5 text-[9px] py-0">Support Team</Badge>}
                        <p className="mt-0.5 text-muted-foreground">{r.message}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-2">
                  <Input
                    placeholder="Write a reply..."
                    className="h-8 text-xs"
                    value={replyDrafts[t._id] || ''}
                    onChange={(e) => setReplyDrafts((p) => ({ ...p, [t._id]: e.target.value }))}
                  />
                  <Button size="sm" variant="secondary" onClick={() => sendReply(t._id)}>
                    <Send className="h-3 w-3" /> Send
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Submit Support Request">
        <form onSubmit={createTicket} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Subject</Label>
            <Input required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="General">General</option>
                <option value="QR Codes">QR Codes</option>
                <option value="Billing & Plans">Billing & Plans</option>
                <option value="Google Review Setup">Google Review Setup</option>
                <option value="Technical">Technical</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Message</Label>
            <Textarea rows={4} required minLength={10} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" size="sm" loading={submitting}>Submit Ticket</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
