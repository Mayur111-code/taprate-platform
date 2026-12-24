import React, { useCallback, useEffect, useState } from 'react';
import { Search, ShieldAlert, Eye } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { BUSINESS_CATEGORIES, type Plan } from '@/lib/types';
import { formatDate, formatNumber } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Select, Label } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { PageHeader, SEOHead } from '@/components/common/Shared';

export function AdminBusinessesPage() {
  const { success, error } = useToast();
  const [items, setItems] = useState<any[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [detail, setDetail] = useState<any>(null);
  const [assignForm, setAssignForm] = useState({ planSlug: 'starter', billingCycle: 'monthly', status: 'active' });

  const load = useCallback(() => {
    const qs = new URLSearchParams();
    if (search.trim()) qs.set('search', search.trim());
    if (category) qs.set('category', category);
    if (status) qs.set('status', status);
    api.get(`/admin/businesses?${qs.toString()}`).then((r) => setItems(r.data.items)).catch(() => {});
  }, [search, category, status]);

  useEffect(() => {
    const t = setTimeout(load, 150);
    return () => clearTimeout(t);
  }, [load]);

  useEffect(() => {
    api.get('/admin/plans').then((r) => setPlans(r.data.plans)).catch(() => {});
  }, []);

  const openDetail = async (id: string) => {
    try {
      const res = await api.get(`/admin/businesses/${id}?reason=Admin+console+inspection`);
      setDetail(res.data);
      setAssignForm({
        planSlug: res.data.subscription?.planId?.slug || 'free',
        billingCycle: res.data.subscription?.billingCycle || 'monthly',
        status: res.data.subscription?.status || 'active',
      });
    } catch (err: any) {
      error('Failed to open business', err?.message);
    }
  };

  const toggleActive = async (biz: any) => {
    const next = !biz.isActive;
    const reason = next ? 'Re-activated by Super Admin' : prompt('Reason for deactivating this account?') || 'Policy review';
    try {
      await api.patch(`/admin/businesses/${biz._id}`, { isActive: next, reason });
      success(`Business ${next ? 'activated' : 'deactivated'}`);
      load();
      if (detail?.business?._id === biz._id) openDetail(biz._id);
    } catch (err: any) {
      error('Action failed', err?.message);
    }
  };

  const assignPlan = async () => {
    if (!detail) return;
    try {
      await api.post(`/admin/subscriptions/${detail.business._id}/assign`, {
        ...assignForm,
        reason: 'Updated via Super Admin console',
      });
      success('Subscription plan updated');
      load();
      openDetail(detail.business._id);
    } catch (err: any) {
      error('Failed to assign plan', err?.message);
    }
  };

  return (
    <div className="space-y-5">
      <SEOHead title="Manage Businesses — Super Admin" />
      <PageHeader title="Businesses" description="Search, inspect (audit-logged), activate/deactivate accounts, and manage subscriptions." />

      <Card>
        <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search name, slug, city..." className="pl-8" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {BUSINESS_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
          <Select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Deactivated</option>
          </Select>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-surface/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3">Business</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3 text-right">QRs / Scans</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((b) => (
                <tr key={b._id} className="hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-foreground">{b.name}</span>
                      {b.isDemo && <Badge variant="warning">Demo</Badge>}
                    </div>
                    <p className="text-[11px] text-muted-foreground">{b.category} · {b.location?.city || '—'}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{b.ownerId?.name}</p>
                    <p className="text-[11px] text-muted-foreground">{b.ownerId?.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={b.subscription?.planSlug === 'free' ? 'secondary' : 'primary'}>
                      {b.subscription?.planName || 'Free'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {b.metrics?.qrCount || 0} / {formatNumber(b.metrics?.totalScans || 0)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={b.isActive ? 'success' : 'destructive'}>{b.isActive ? 'Active' : 'Disabled'}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                    <Button size="sm" variant="outline" onClick={() => openDetail(b._id)}>
                      <Eye className="h-3 w-3" /> Inspect
                    </Button>
                    <Button size="sm" variant={b.isActive ? 'ghost' : 'outline'} onClick={() => toggleActive(b)}>
                      {b.isActive ? 'Deactivate' : 'Activate'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail?.business?.name || 'Business Detail'}
        description="This inspection has been recorded in the platform audit log. Private customer contacts are hidden."
        maxWidth="max-w-xl"
      >
        {detail && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 p-2.5 text-primary">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>Audit trail recorded for this view. Private feedback contact PII is excluded.</span>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-lg bg-muted/40 p-3.5">
              <div><span className="text-muted-foreground">Owner:</span> <strong className="block">{detail.business.ownerId?.name} ({detail.business.ownerId?.email})</strong></div>
              <div><span className="text-muted-foreground">Profile Slug:</span> <strong className="block font-mono">/b/{detail.business.slug}</strong></div>
              <div><span className="text-muted-foreground">Feedback Entries:</span> <strong className="block">{detail.metrics.feedbackCount} (avg {detail.metrics.avgRating || '—'}★)</strong></div>
              <div><span className="text-muted-foreground">Created:</span> <strong className="block">{formatDate(detail.business.createdAt)}</strong></div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-border">
              <p className="font-semibold">Manage Subscription Plan</p>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <Label>Plan</Label>
                  <Select value={assignForm.planSlug} onChange={(e) => setAssignForm({ ...assignForm, planSlug: e.target.value })}>
                    {plans.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
                  </Select>
                </div>
                <div>
                  <Label>Cycle</Label>
                  <Select value={assignForm.billingCycle} onChange={(e) => setAssignForm({ ...assignForm, billingCycle: e.target.value })}>
                    <option value="monthly">Monthly</option>
                    <option value="annual">Annual</option>
                    <option value="lifetime">Lifetime</option>
                  </Select>
                </div>
                <div>
                  <Label>Status</Label>
                  <Select value={assignForm.status} onChange={(e) => setAssignForm({ ...assignForm, status: e.target.value })}>
                    <option value="active">Active</option>
                    <option value="trialing">Trialing</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="expired">Expired</option>
                  </Select>
                </div>
              </div>
              <Button size="sm" variant="primary" onClick={assignPlan}>Apply Plan Update</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
