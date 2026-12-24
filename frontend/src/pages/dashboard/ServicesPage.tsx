import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Scissors } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { formatINR } from '@/lib/utils';
import type { ServiceItem } from '@/lib/types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge, EmptyState, Skeleton } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Textarea, Label, Select, Switch } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { ImageUploadField } from '@/components/common/ImageUploadField';
import { PageHeader, SEOHead } from '@/components/common/Shared';

const BLANK_FORM = {
  name: '',
  category: 'General',
  description: '',
  price: 0,
  priceType: 'fixed' as ServiceItem['priceType'],
  maxPrice: '' as string | number,
  durationMinutes: '' as string | number,
  image: { url: '', fileId: '' },
  isFeatured: false,
  isAvailable: true,
};

export function ServicesPage() {
  const { success, error } = useToast();
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceItem | null>(null);
  const [form, setForm] = useState(BLANK_FORM);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    api
      .get<{ data: { services: ServiceItem[] } }>('/services')
      .then((res) => setServices(res.data.services))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(BLANK_FORM);
    setModalOpen(true);
  };

  const openEdit = (svc: ServiceItem) => {
    setEditing(svc);
    setForm({
      name: svc.name,
      category: svc.category || 'General',
      description: svc.description || '',
      price: svc.price,
      priceType: svc.priceType,
      maxPrice: svc.maxPrice ?? '',
      durationMinutes: svc.durationMinutes ?? '',
      image: svc.image?.url ? { url: svc.image.url, fileId: svc.image.fileId || '' } : { url: '', fileId: '' },
      isFeatured: Boolean(svc.isFeatured),
      isAvailable: svc.isAvailable !== false,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      name: form.name,
      category: form.category,
      description: form.description,
      price: Number(form.price || 0),
      priceType: form.priceType,
      maxPrice: form.priceType === 'range' && form.maxPrice !== '' ? Number(form.maxPrice) : null,
      durationMinutes: form.durationMinutes !== '' ? Number(form.durationMinutes) : null,
      image: form.image,
      isFeatured: form.isFeatured,
      isAvailable: form.isAvailable,
    };
    try {
      if (editing) {
        await api.patch(`/services/${editing._id}`, payload);
        success('Service updated');
      } else {
        await api.post('/services', payload);
        success('Service added');
      }
      setModalOpen(false);
      load();
    } catch (err: any) {
      error('Save failed', err?.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (svc: ServiceItem) => {
    if (!confirm(`Delete "${svc.name}"?`)) return;
    try {
      await api.delete(`/services/${svc._id}`);
      success('Service deleted');
      load();
    } catch (err: any) {
      error('Delete failed', err?.message);
    }
  };

  return (
    <div>
      <SEOHead title="Services & Pricing — TAPRATE" />
      <PageHeader
        title="Services & Pricing"
        description="Display your menu, treatments, memberships, or courses cleanly on your digital profile."
        actions={
          <Button variant="primary" size="sm" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" /> Add Service
          </Button>
        }
      />

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
        </div>
      ) : services.length === 0 ? (
        <EmptyState
          icon={Scissors}
          title="No services listed yet"
          description="Add your services with INR pricing so customers can browse them right after scanning your QR."
          action={<Button variant="primary" size="sm" onClick={openCreate}><Plus className="h-3.5 w-3.5" /> Add First Service</Button>}
        />
      ) : (
        <Card>
          <CardContent className="p-0 divide-y divide-border">
            {services.map((svc) => (
              <div key={svc._id} className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 p-4 hover:bg-muted/30">
                <div className="flex items-center gap-3 min-w-0">
                  {svc.image?.url ? (
                    <img src={svc.image.url} alt={svc.name} className="h-12 w-12 rounded-lg object-cover border border-border shrink-0" />
                  ) : (
                    <div className="h-12 w-12 rounded-lg bg-muted/70 flex items-center justify-center text-muted-foreground shrink-0">
                      <Scissors className="h-4 w-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-foreground truncate">{svc.name}</p>
                      {svc.isFeatured && <Badge variant="primary">Featured</Badge>}
                      {svc.isAvailable === false && <Badge variant="secondary">Hidden</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      {svc.category}
                      {svc.durationMinutes ? ` · ${svc.durationMinutes} min` : ''}
                      {svc.description ? ` · ${svc.description}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4 shrink-0 ml-auto">
                  <span className="text-sm font-semibold tabular-nums">
                    {svc.priceType === 'free'
                      ? 'Free'
                      : svc.priceType === 'starting'
                      ? `From ${formatINR(svc.price)}`
                      : svc.priceType === 'range' && svc.maxPrice
                      ? `${formatINR(svc.price)}–${formatINR(svc.maxPrice)}`
                      : formatINR(svc.price)}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon-sm" onClick={() => openEdit(svc)}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button variant="ghost" size="icon-sm" onClick={() => handleDelete(svc)}><Trash2 className="h-3.5 w-3.5 text-rose-600" /></Button>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Service' : 'Add Service'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Service Name</Label>
              <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Signature Haircut" />
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Hair / Skin / Coffee" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Short Description</Label>
            <Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Price Type</Label>
              <Select value={form.priceType} onChange={(e) => setForm({ ...form, priceType: e.target.value as any })}>
                <option value="fixed">Fixed</option>
                <option value="starting">Starting From</option>
                <option value="range">Range</option>
                <option value="free">Free</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Price (₹)</Label>
              <Input type="number" min={0} disabled={form.priceType === 'free'} value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} />
            </div>
            {form.priceType === 'range' ? (
              <div className="space-y-1.5">
                <Label>Max Price (₹)</Label>
                <Input type="number" min={0} value={form.maxPrice} onChange={(e) => setForm({ ...form, maxPrice: e.target.value })} />
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label>Duration (min)</Label>
                <Input type="number" min={0} placeholder="45" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} />
              </div>
            )}
          </div>

          <ImageUploadField
            label="Service Image (Optional)"
            category="services"
            value={form.image}
            onChange={(asset) => setForm({ ...form, image: { url: asset.url, fileId: asset.fileId || '' } })}
          />

          <div className="flex items-center gap-6 pt-1">
            <label className="flex items-center gap-2 text-xs">
              <Switch checked={form.isFeatured} onCheckedChange={(v) => setForm({ ...form, isFeatured: v })} />
              Featured
            </label>
            <label className="flex items-center gap-2 text-xs">
              <Switch checked={form.isAvailable} onCheckedChange={(v) => setForm({ ...form, isAvailable: v })} />
              Visible on profile
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" size="sm" loading={saving}>{editing ? 'Save Changes' : 'Add Service'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
