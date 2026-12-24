import React, { useEffect, useState } from 'react';
import { Save, ExternalLink } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { BUSINESS_CATEGORIES, INDIAN_STATES, type Business, type OpeningHour } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input, Textarea, Label, Select, Switch } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { PageHeader, SEOHead } from '@/components/common/Shared';

export function MyBusinessPage() {
  const { business, setBusiness } = useAuth();
  const { success, error } = useToast();
  const [form, setForm] = useState<Partial<Business> | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (business) {
      setForm({
        name: business.name,
        slug: business.slug,
        category: business.category,
        tagline: business.tagline,
        description: business.description,
        phone: business.phone,
        email: business.email,
        isPublished: business.isPublished,
        location: { ...business.location },
        googleBusiness: { ...business.googleBusiness },
        openingHours: business.openingHours.map((h) => ({ ...h })),
      });
    }
  }, [business]);

  if (!form) return null;

  const updateHour = (idx: number, patch: Partial<OpeningHour>) => {
    const next = (form.openingHours || []).map((h, i) => (i === idx ? { ...h, ...patch } : h));
    setForm({ ...form, openingHours: next });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.patch<{ data: { business: Business } }>('/business/me', form);
      setBusiness(res.data.business);
      success('Business details saved');
    } catch (err: any) {
      error('Save failed', err?.message || 'Please check your entries.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <SEOHead title="My Business — TAPRATE" />
      <PageHeader
        title="My Business"
        description="Update your core details, location, Google Review URL, and opening hours."
        actions={
          <div className="flex items-center gap-2">
            {business?.slug && (
              <a href={`/b/${business.slug}`} target="_blank" rel="noreferrer">
                <Button type="button" variant="outline" size="sm">
                  <ExternalLink className="h-3.5 w-3.5" />
                  Preview
                </Button>
              </a>
            )}
            <Button type="submit" variant="primary" size="sm" loading={saving}>
              <Save className="h-3.5 w-3.5" />
              Save Changes
            </Button>
          </div>
        }
      />

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Publishing Status</CardTitle>
            <CardDescription className="mt-1">Control whether your public profile is visible to customers.</CardDescription>
          </div>
          <Switch checked={Boolean(form.isPublished)} onCheckedChange={(v) => setForm({ ...form, isPublished: v })} />
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Business Name</Label>
            <Input value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="space-y-1.5">
            <Label>Public Profile URL Slug</Label>
            <div className="flex items-center">
              <span className="inline-flex h-9 items-center rounded-l-lg border border-r-0 border-input bg-muted px-2.5 text-xs text-muted-foreground">/b/</span>
              <Input
                className="rounded-l-none font-mono text-xs"
                value={form.slug || ''}
                onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select value={form.category || ''} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {BUSINESS_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Contact Phone</Label>
            <Input value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label>Business Email</Label>
            <Input type="email" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label>Short Tagline</Label>
            <Input value={form.tagline || ''} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label>Description</Label>
            <Textarea rows={3} value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Location & Google Maps</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5 md:col-span-2">
            <Label>Street Address</Label>
            <Input value={form.location?.address || ''} onChange={(e) => setForm({ ...form, location: { ...form.location!, address: e.target.value } })} />
          </div>
          <div className="space-y-1.5">
            <Label>City</Label>
            <Input value={form.location?.city || ''} onChange={(e) => setForm({ ...form, location: { ...form.location!, city: e.target.value } })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>State</Label>
              <Select value={form.location?.state || 'Maharashtra'} onChange={(e) => setForm({ ...form, location: { ...form.location!, state: e.target.value } })}>
                {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Pincode</Label>
              <Input value={form.location?.pincode || ''} onChange={(e) => setForm({ ...form, location: { ...form.location!, pincode: e.target.value } })} />
            </div>
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label>Google Maps URL</Label>
            <Input placeholder="https://maps.google.com/?q=..." value={form.location?.googleMapsUrl || ''} onChange={(e) => setForm({ ...form, location: { ...form.location!, googleMapsUrl: e.target.value } })} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Google Business Profile & Review Link</CardTitle>
          <CardDescription>Displayed equally to every customer regardless of rating (zero review gating).</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Google Business Profile URL</Label>
            <Input value={form.googleBusiness?.profileUrl || ''} onChange={(e) => setForm({ ...form, googleBusiness: { ...form.googleBusiness!, profileUrl: e.target.value } })} />
          </div>
          <div className="space-y-1.5">
            <Label>Google Review URL</Label>
            <Input value={form.googleBusiness?.reviewUrl || ''} onChange={(e) => setForm({ ...form, googleBusiness: { ...form.googleBusiness!, reviewUrl: e.target.value } })} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Opening Hours</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border">
          {(form.openingHours || []).map((h, idx) => (
            <div key={h.day} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs">
              <span className="w-24 font-medium">{h.day}</span>
              <div className="flex items-center gap-2">
                <Switch checked={!h.closed} onCheckedChange={(open) => updateHour(idx, { closed: !open })} />
                <span className="w-12 text-muted-foreground">{h.closed ? 'Closed' : 'Open'}</span>
              </div>
              {!h.closed ? (
                <div className="flex items-center gap-2">
                  <Input type="time" value={h.open} onChange={(e) => updateHour(idx, { open: e.target.value })} className="h-8 w-28 text-xs" />
                  <span className="text-muted-foreground">to</span>
                  <Input type="time" value={h.close} onChange={(e) => updateHour(idx, { close: e.target.value })} className="h-8 w-28 text-xs" />
                </div>
              ) : (
                <span className="text-muted-foreground w-60 text-right">Closed all day</span>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </form>
  );
}
