import React, { useState } from 'react';
import { Mail, MapPin, CheckCircle2 } from 'lucide-react';
import { MarketingLayout } from '@/components/layout/MarketingLayout';
import { Button } from '@/components/ui/button';
import { Input, Textarea, Label, Select } from '@/components/ui/input';
import { SEOHead } from '@/components/common/Shared';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

export function ContactPage() {
  const { error } = useToast();
  const [form, setForm] = useState({
    contactName: '',
    contactEmail: '',
    category: 'Sales',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [ticketCode, setTicketCode] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post<{ data: { ticketCode: string } }>('/public/contact', form, true);
      setTicketCode(res.data.ticketCode);
    } catch (err: any) {
      error('Could not send message', err?.message || 'Please check your entries.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MarketingLayout>
      <SEOHead title="Contact — TAPRATE" description="Get in touch with the TAPRATE team." />
      <section className="mx-auto max-w-5xl px-4 sm:px-6 py-16 md:py-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">Contact</p>
            <h1 className="text-3xl font-semibold tracking-tight">We’re here to help.</h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Questions about multi-branch rollouts, acrylic QR stands, or upgrading your plan? Send us a note and our team will respond promptly.
            </p>
            <div className="space-y-3 pt-2 text-xs text-muted-foreground">
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-foreground" />
                <span>support@taprate.in</span>
              </div>
              <div className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-foreground" />
                <span>Maharashtra, India</span>
              </div>
            </div>
          </div>

          <div className="md:col-span-7">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-subtle">
              {ticketCode ? (
                <div className="py-10 text-center space-y-3">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <h2 className="text-base font-semibold">Message received</h2>
                  <p className="text-xs text-muted-foreground">
                    Reference ID: <span className="font-mono font-semibold text-foreground">{ticketCode}</span>
                  </p>
                  <Button variant="outline" size="sm" onClick={() => { setTicketCode(''); setForm({ contactName: '', contactEmail: '', category: 'Sales', subject: '', message: '' }); }}>
                    Send another message
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="c-name">Full Name</Label>
                      <Input id="c-name" required value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="c-email">Email</Label>
                      <Input id="c-email" type="email" required value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="c-cat">Topic</Label>
                      <Select id="c-cat" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                        <option value="Sales">Sales & Demo</option>
                        <option value="Billing & Plans">Billing & Plans</option>
                        <option value="QR Codes">QR Codes & Stands</option>
                        <option value="Technical">Technical Support</option>
                        <option value="General">General Enquiry</option>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="c-sub">Subject</Label>
                      <Input id="c-sub" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="c-msg">Message</Label>
                    <Textarea id="c-msg" rows={4} required minLength={10} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
                  </div>
                  <Button type="submit" variant="primary" className="w-full" loading={submitting}>
                    Send Message
                  </Button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}
