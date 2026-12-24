import React, { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Plus,
  Download,
  Printer,
  Pause,
  Play,
  Trash2,
  ExternalLink,
  Copy,
  QrCode as QrIcon,
  Pencil,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { downloadSvgAsPng, downloadSvgElement, printQrStand } from '@/lib/qrExport';
import { formatNumber, formatRelativeTime } from '@/lib/utils';
import type { QrCodeItem } from '@/lib/types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge, EmptyState, Skeleton } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Label, Select } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { PageHeader, SEOHead } from '@/components/common/Shared';

interface Quota {
  used: number;
  max: number;
  unlimited: boolean;
  planName: string;
  planSlug: string;
}

export function QrManagementPage() {
  const { business } = useAuth();
  const { success, error } = useToast();
  const [items, setItems] = useState<QrCodeItem[]>([]);
  const [quota, setQuota] = useState<Quota | null>(null);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<QrCodeItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    locationLabel: '',
    targetMode: 'hub' as 'hub' | 'feedback',
    fgColor: '#09090B',
    includeLogo: false,
    standTitle: 'Scan to connect & share feedback',
    standSubtitle: 'View services, contact us, or rate your experience',
  });

  const svgRefs = useRef<Record<string, SVGSVGElement | null>>({});

  const load = () => {
    setLoading(true);
    api
      .get<{ data: { qrCodes: QrCodeItem[]; quota: Quota } }>('/qr')
      .then((res) => {
        setItems(res.data.qrCodes);
        setQuota(res.data.quota);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: '',
      locationLabel: '',
      targetMode: 'hub',
      fgColor: business?.branding?.primaryColor || '#09090B',
      includeLogo: Boolean(business?.branding?.logo?.url),
      standTitle: 'Scan to connect & share feedback',
      standSubtitle: `Connect with ${business?.name || 'us'} or rate your visit`,
    });
    setModalOpen(true);
  };

  const openEdit = (qr: QrCodeItem) => {
    setEditing(qr);
    setForm({
      name: qr.name,
      locationLabel: qr.locationLabel || '',
      targetMode: qr.targetMode || 'hub',
      fgColor: qr.style?.fgColor || '#09090B',
      includeLogo: Boolean(qr.style?.includeLogo),
      standTitle: qr.style?.standTitle || '',
      standSubtitle: qr.style?.standSubtitle || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      name: form.name,
      locationLabel: form.locationLabel,
      targetMode: form.targetMode,
      style: {
        fgColor: form.fgColor,
        bgColor: '#FFFFFF',
        includeLogo: form.includeLogo,
        standTitle: form.standTitle,
        standSubtitle: form.standSubtitle,
      },
    };
    try {
      if (editing) {
        await api.patch(`/qr/${editing._id}`, payload);
        success('QR code updated');
      } else {
        await api.post('/qr', payload);
        success('Smart QR code created');
      }
      setModalOpen(false);
      load();
    } catch (err: any) {
      error('Could not save QR code', err?.message || 'Please check plan limits.');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (qr: QrCodeItem) => {
    try {
      await api.patch(`/qr/${qr._id}`, { status: qr.status === 'active' ? 'paused' : 'active' });
      success(`QR code ${qr.status === 'active' ? 'paused' : 'activated'}`);
      load();
    } catch (err: any) {
      error('Update failed', err?.message);
    }
  };

  const handleDelete = async (qr: QrCodeItem) => {
    if (!confirm(`Delete QR code "${qr.name}"? Printed stands using this code will stop working.`)) return;
    try {
      await api.delete(`/qr/${qr._id}`);
      success('QR code deleted');
      load();
    } catch (err: any) {
      error('Delete failed', err?.message);
    }
  };

  const copyLink = (url: string) => {
    navigator.clipboard.writeText(url).then(() => success('QR link copied')).catch(() => {});
  };

  const handlePrint = (qr: QrCodeItem) => {
    const svg = svgRefs.current[qr._id];
    if (!svg) return;
    printQrStand({
      businessName: business?.name || 'Business',
      category: business?.category || 'Local Business',
      qrLabel: qr.name,
      title: qr.style?.standTitle || 'Scan to connect & share feedback',
      subtitle: qr.style?.standSubtitle || 'Share your experience or connect with us',
      accentColor: qr.style?.fgColor || business?.branding?.primaryColor || '#4F46E5',
      svgMarkup: svg.outerHTML,
      showBranding: !business?.branding?.hidePlatformBranding,
    });
  };

  const atQuota = quota ? quota.used >= quota.max : false;

  return (
    <div>
      <SEOHead title="QR Management — TAPRATE" />
      <PageHeader
        title="Smart QR Management"
        description="Dynamic QR codes linked to your live business hub — update anytime without reprinting."
        actions={
          <Button variant="primary" size="sm" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" />
            Create QR Code
          </Button>
        }
      />

      {quota && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-medium text-foreground">
              {quota.planName} Plan Quota:
            </span>
            <Badge variant={atQuota ? 'warning' : 'secondary'}>
              {quota.used} / {quota.unlimited ? `${quota.max} (fair use)` : quota.max} QR codes
            </Badge>
          </div>
          {atQuota && (
            <Link to="/dashboard/subscription" className="font-medium text-primary hover:underline">
              Upgrade plan for more QR codes →
            </Link>
          )}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <Skeleton className="h-72 w-full rounded-xl" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={QrIcon}
          title="No smart QR codes yet"
          description="Generate your first QR code for reception, billing counter, or waiting area."
          action={
            <Button variant="primary" size="sm" onClick={openCreate}>
              <Plus className="h-3.5 w-3.5" /> Create QR Code
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {items.map((qr) => {
            // In preview sandbox, build dynamic link based on current origin so scanning/opening works right away!
            const liveUrl = `${window.location.origin}/q/${qr.code}`;
            const logoUrl = qr.style?.includeLogo && business?.branding?.logo?.url ? business.branding.logo.url : undefined;

            return (
              <Card key={qr._id} className="overflow-hidden flex flex-col">
                <CardContent className="p-5 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-foreground truncate">{qr.name}</h3>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {qr.locationLabel || 'General placement'} · <span className="font-mono">{qr.code}</span>
                      </p>
                    </div>
                    <Badge variant={qr.status === 'active' ? 'success' : 'secondary'}>{qr.status}</Badge>
                  </div>

                  {/* QR Display */}
                  <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-white p-5 mb-4">
                    <QRCodeSVG
                      ref={(el) => {
                        svgRefs.current[qr._id] = el;
                      }}
                      value={liveUrl}
                      size={160}
                      fgColor={qr.style?.fgColor || '#09090B'}
                      bgColor="#FFFFFF"
                      level={logoUrl ? 'H' : 'M'}
                      imageSettings={
                        logoUrl
                          ? { src: logoUrl, height: 32, width: 32, excavate: true }
                          : undefined
                      }
                    />
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/50 px-3 py-2 text-xs mb-4">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Total Scans</p>
                      <p className="font-semibold tabular-nums">{formatNumber(qr.scanCount)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Last Scan</p>
                      <p className="font-medium truncate">{formatRelativeTime(qr.lastScannedAt)}</p>
                    </div>
                  </div>

                  {/* Downloads & Actions */}
                  <div className="grid grid-cols-3 gap-1.5 mb-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        downloadSvgAsPng(
                          svgRefs.current[qr._id],
                          `${business?.slug || 'taprate'}-${qr.code}`,
                          1024,
                          '#FFFFFF'
                        )
                      }
                    >
                      <Download className="h-3 w-3" /> PNG
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        downloadSvgElement(
                          svgRefs.current[qr._id],
                          `${business?.slug || 'taprate'}-${qr.code}`
                        )
                      }
                    >
                      <Download className="h-3 w-3" /> SVG
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handlePrint(qr)}>
                      <Printer className="h-3 w-3" /> Stand
                    </Button>
                  </div>

                  <div className="mt-auto pt-2 border-t border-border flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1">
                      <a
                        href={`/q/${qr.code}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-primary hover:bg-primary/10"
                      >
                        <ExternalLink className="h-3 w-3" /> Test Scan
                      </a>
                      <button
                        onClick={() => copyLink(liveUrl)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                        title="Copy link"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-0.5">
                      <button
                        onClick={() => openEdit(qr)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                        title="Edit"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => toggleStatus(qr)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                        title={qr.status === 'active' ? 'Pause QR' : 'Resume QR'}
                      >
                        {qr.status === 'active' ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        onClick={() => handleDelete(qr)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30"
                        title="Delete QR"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Smart QR Code' : 'Create Smart QR Code'}
        description="Customize the placement name, colors, and printable stand text."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>QR Name</Label>
              <Input placeholder="e.g., Reception Desk" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Location Label</Label>
              <Input placeholder="e.g., Main Entry" value={form.locationLabel} onChange={(e) => setForm({ ...form, locationLabel: e.target.value })} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Destination Mode</Label>
              <Select value={form.targetMode} onChange={(e) => setForm({ ...form, targetMode: e.target.value as any })}>
                <option value="hub">Rating + Business Hub</option>
                <option value="feedback">Feedback Focus</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>QR Foreground Colour</Label>
              <div className="flex items-center gap-2">
                <Input type="color" value={form.fgColor} onChange={(e) => setForm({ ...form, fgColor: e.target.value })} className="h-9 w-14 p-1 cursor-pointer" />
                <span className="font-mono text-xs text-muted-foreground">{form.fgColor}</span>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Stand Template Headline</Label>
            <Input value={form.standTitle} onChange={(e) => setForm({ ...form, standTitle: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label>Stand Template Subtitle</Label>
            <Input value={form.standSubtitle} onChange={(e) => setForm({ ...form, standSubtitle: e.target.value })} />
          </div>

          {business?.branding?.logo?.url && (
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={form.includeLogo}
                onChange={(e) => setForm({ ...form, includeLogo: e.target.checked })}
                className="rounded border-input"
              />
              Embed business logo in QR centre
            </label>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" loading={saving}>
              {editing ? 'Save Changes' : 'Create QR Code'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
