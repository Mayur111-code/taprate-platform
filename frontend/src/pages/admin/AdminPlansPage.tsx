import React, { useEffect, useState } from 'react';
import { Plus, Pencil } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { formatINR } from '@/lib/utils';
import type { Plan } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea, Switch } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { PageHeader, SEOHead } from '@/components/common/Shared';

const BLANK = {
  name: '',
  slug: '',
  description: '',
  priceMonthly: 0,
  priceAnnual: 0,
  trialDays: 0,
  isPopular: false,
  isEnabled: true,
  sortOrder: 4,
  featuresText: '',
  maxQrCodes: 5,
  analyticsRetentionDays: 30,
  removeBranding: true,
  prioritySupport: false,
};

export function AdminPlansPage() {
  const { success, error } = useToast();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Plan | null>(null);
  const [form, setForm] = useState(BLANK);

  const load = () => {
    api.get<{ data: { plans: Plan[] } }>('/admin/plans').then((r) => setPlans(r.data.plans)).catch(() => {});
  };

  useEffect(() => { load(); }, []);

  const openEdit = (p: Plan) => {
    setEditing(p);
    setForm({
      name: p.name,
      slug: p.slug,
      description: p.description,
      priceMonthly: p.priceMonthly,
      priceAnnual: p.priceAnnual,
      trialDays: p.trialDays || 0,
      isPopular: p.isPopular,
      isEnabled: p.isEnabled,
      sortOrder: p.sortOrder,
      featuresText: (p.features || []).join('\n'),
      maxQrCodes: p.limits.maxQrCodes,
      analyticsRetentionDays: p.limits.analyticsRetentionDays,
      removeBranding: p.limits.removeBranding,
      prioritySupport: p.limits.prioritySupport,
    });
    setModalOpen(true);
  };

  const openNew = () => {
    setEditing(null);
    setForm(BLANK);
    setModalOpen(true);
  };

  const savePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      slug: form.slug.toLowerCase(),
      description: form.description,
      priceMonthly: Number(form.priceMonthly),
      priceAnnual: Number(form.priceAnnual),
      trialDays: Number(form.trialDays),
      isPopular: form.isPopular,
      isEnabled: form.isEnabled,
      sortOrder: Number(form.sortOrder),
      features: form.featuresText.split('\n').map((s) => s.trim()).filter(Boolean),
      limits: {
        maxBusinesses: 1,
        maxQrCodes: Number(form.maxQrCodes),
        analyticsRetentionDays: Number(form.analyticsRetentionDays),
        advancedCustomization: Number(form.priceMonthly) > 0,
        premiumCustomization: Number(form.priceMonthly) >= 399,
        removeBranding: form.removeBranding,
        completeFeedbackTools: Number(form.priceMonthly) > 0,
        prioritySupport: form.prioritySupport,
      },
    };
    try {
      if (editing) await api.patch(`/admin/plans/${editing._id}`, payload);
      else await api.post('/admin/plans', payload);
      success(editing ? 'Plan updated' : 'Plan created');
      setModalOpen(false);
      load();
    } catch (err: any) {
      error('Could not save plan', err?.message);
    }
  };

  return (
    <div className="space-y-5">
      <SEOHead title="Plans — Super Admin" />
      <PageHeader
        title="Subscription Plans"
        description="Configure pricing, QR limits (-1 for unlimited fair use), and feature entitlements."
        actions={<Button size="sm" variant="primary" onClick={openNew}><Plus className="h-3.5 w-3.5" /> Create Plan</Button>}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {plans.map((p) => (
          <Card key={p._id}>
            <CardHeader className="flex-row items-start justify-between space-y-0">
              <div>
                <CardTitle className="text-base">{p.name}</CardTitle>
                <CardDescription className="font-mono text-[11px]">{p.slug}</CardDescription>
              </div>
              <Badge variant={p.isEnabled ? 'success' : 'secondary'}>{p.isEnabled ? 'Enabled' : 'Disabled'}</Badge>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <p className="text-lg font-semibold tabular-nums">
                {formatINR(p.priceMonthly)}<span className="text-xs font-normal text-muted-foreground">/mo</span> ·{' '}
                {formatINR(p.priceAnnual)}<span className="text-xs font-normal text-muted-foreground">/yr</span>
              </p>
              <div className="rounded-lg bg-muted/50 p-3 space-y-1">
                <p>QR limit: <strong>{p.limits.maxQrCodes === -1 ? 'Unlimited (fair use)' : p.limits.maxQrCodes}</strong></p>
                <p>Analytics retention: <strong>{p.limits.analyticsRetentionDays} days</strong></p>
                <p>Remove branding: <strong>{p.limits.removeBranding ? 'Yes' : 'No'}</strong></p>
              </div>
              <Button size="sm" variant="outline" className="w-full" onClick={() => openEdit(p)}>
                <Pencil className="h-3 w-3" /> Edit Plan
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit ${editing.name}` : 'Create Plan'}>
        <form onSubmit={savePlan} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label>Name</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="space-y-1"><Label>Slug</Label><Input required disabled={Boolean(editing)} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} /></div>
          </div>
          <div className="space-y-1"><Label>Description</Label><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1"><Label>Monthly (₹)</Label><Input type="number" min={0} value={form.priceMonthly} onChange={(e) => setForm({ ...form, priceMonthly: Number(e.target.value) })} /></div>
            <div className="space-y-1"><Label>Annual (₹)</Label><Input type="number" min={0} value={form.priceAnnual} onChange={(e) => setForm({ ...form, priceAnnual: Number(e.target.value) })} /></div>
            <div className="space-y-1"><Label>Trial Days</Label><Input type="number" min={0} value={form.trialDays} onChange={(e) => setForm({ ...form, trialDays: Number(e.target.value) })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label>Max QR Codes (-1 = Unlimited)</Label><Input type="number" min={-1} value={form.maxQrCodes} onChange={(e) => setForm({ ...form, maxQrCodes: Number(e.target.value) })} /></div>
            <div className="space-y-1"><Label>Analytics Days</Label><Input type="number" min={1} value={form.analyticsRetentionDays} onChange={(e) => setForm({ ...form, analyticsRetentionDays: Number(e.target.value) })} /></div>
          </div>
          <div className="space-y-1"><Label>Features (one per line)</Label><Textarea rows={4} value={form.featuresText} onChange={(e) => setForm({ ...form, featuresText: e.target.value })} /></div>
          <div className="flex flex-wrap gap-5 pt-1 text-xs">
            <label className="flex items-center gap-2"><Switch checked={form.isEnabled} onCheckedChange={(v) => setForm({ ...form, isEnabled: v })} /> Enabled</label>
            <label className="flex items-center gap-2"><Switch checked={form.removeBranding} onCheckedChange={(v) => setForm({ ...form, removeBranding: v })} /> Remove branding</label>
            <label className="flex items-center gap-2"><Switch checked={form.prioritySupport} onCheckedChange={(v) => setForm({ ...form, prioritySupport: v })} /> Priority support</label>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" size="sm">Save Plan</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
