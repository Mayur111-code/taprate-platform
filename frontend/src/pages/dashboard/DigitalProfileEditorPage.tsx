import React, { useEffect, useState } from 'react';
import { Save, ExternalLink, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import type { Business, PlanLimits, ServiceItem } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input, Label, Textarea, Switch } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { PageHeader, SEOHead } from '@/components/common/Shared';
import { ImageUploadField } from '@/components/common/ImageUploadField';
import { DigitalProfileView } from '@/components/business/DigitalProfileView';

const COLOR_PRESETS = ['#4F46E5', '#09090B', '#0F766E', '#2563EB', '#B45309', '#BE123C', '#15803D', '#7C3AED'];

export function DigitalProfileEditorPage() {
  const { business, setBusiness } = useAuth();
  const { success, error } = useToast();
  const [draft, setDraft] = useState<Partial<Business> | null>(null);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [limits, setLimits] = useState<PlanLimits | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (business) setDraft(JSON.parse(JSON.stringify(business)));
    api
      .get<{ data: { planLimits: PlanLimits } }>('/business/me')
      .then((res) => setLimits(res.data.planLimits))
      .catch(() => {});
    api
      .get<{ data: { services: ServiceItem[] } }>('/services')
      .then((res) => setServices(res.data.services.filter((s) => s.isAvailable !== false)))
      .catch(() => {});
  }, [business]);

  if (!draft) return null;

  const updateBranding = (patch: Partial<Business['branding']>) => {
    setDraft((prev) => ({
      ...prev,
      branding: { ...prev!.branding!, ...patch },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await api.patch<{ data: { business: Business } }>('/business/me', {
        tagline: draft.tagline,
        description: draft.description,
        branding: draft.branding,
      });
      setBusiness(res.data.business);
      success('Digital profile updated', 'Changes are live immediately.');
    } catch (err: any) {
      error('Save failed', err?.message || 'Unable to save customization.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <SEOHead title="Digital Profile Editor — TAPRATE" />
      <PageHeader
        title="Digital Profile Editor"
        description="Customize how your public business hub looks on customer phones with live preview."
        actions={
          <div className="flex items-center gap-2">
            {business?.slug && (
              <a href={`/b/${business.slug}`} target="_blank" rel="noreferrer">
                <Button variant="outline" size="sm">
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open Live
                </Button>
              </a>
            )}
            <Button variant="primary" size="sm" loading={saving} onClick={handleSave}>
              <Save className="h-3.5 w-3.5" />
              Publish Changes
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls */}
        <div className="lg:col-span-7 space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Brand Media (ImageKit)</CardTitle>
              <CardDescription>Stored securely in ImageKit cloud storage — never local disk.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <ImageUploadField
                label="Business Logo"
                category="logos"
                value={draft.branding?.logo}
                onChange={(asset) => updateBranding({ logo: asset })}
              />
              <ImageUploadField
                label="Cover Image"
                category="covers"
                aspect="wide"
                value={draft.branding?.coverImage}
                onChange={(asset) => updateBranding({ coverImage: asset })}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Colors & Style</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <Label>Primary Brand Colour</Label>
                <div className="flex flex-wrap items-center gap-2">
                  {COLOR_PRESETS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => updateBranding({ primaryColor: hex })}
                      className={`h-8 w-8 rounded-full border-2 transition-transform ${
                        draft.branding?.primaryColor === hex ? 'border-foreground scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <Input
                    type="color"
                    value={draft.branding?.primaryColor || '#4F46E5'}
                    onChange={(e) => updateBranding({ primaryColor: e.target.value })}
                    className="h-8 w-12 p-1 cursor-pointer"
                  />
                  <span className="font-mono text-xs text-muted-foreground">{draft.branding?.primaryColor}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Button Style</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['rounded', 'pill', 'sharp'] as const).map((style) => (
                      <button
                        key={style}
                        type="button"
                        onClick={() => updateBranding({ buttonStyle: style })}
                        className={`h-9 border text-xs font-medium capitalize transition-colors ${
                          style === 'pill' ? 'rounded-full' : style === 'sharp' ? 'rounded-none' : 'rounded-lg'
                        } ${
                          draft.branding?.buttonStyle === style
                            ? 'border-primary bg-primary/10 text-primary'
                            : 'border-border hover:bg-muted'
                        }`}
                      >
                        {style}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Background Variant</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['clean', 'tinted', 'minimal'] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => updateBranding({ themeVariant: v })}
                        className={`h-9 rounded-lg border text-xs font-medium capitalize transition-colors ${
                          draft.branding?.themeVariant === v
                            ? 'border-primary bg-primary/10 text-primary'
                            : 'border-border hover:bg-muted'
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border p-3.5">
                <div>
                  <p className="text-xs font-semibold flex items-center gap-1.5">
                    Remove “Powered by TAPRATE” branding
                    {limits && !limits.removeBranding && <Lock className="h-3 w-3 text-muted-foreground" />}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {limits?.removeBranding
                      ? 'Hide TAPRATE attribution from your public profile and printed QR stands.'
                      : 'Available on Starter and Growth plans.'}
                  </p>
                </div>
                {limits?.removeBranding ? (
                  <Switch
                    checked={Boolean(draft.branding?.hidePlatformBranding)}
                    onCheckedChange={(v) => updateBranding({ hidePlatformBranding: v })}
                  />
                ) : (
                  <Link to="/dashboard/subscription">
                    <Button size="sm" variant="outline">Upgrade</Button>
                  </Link>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Profile Copy</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3.5">
              <div className="space-y-1.5">
                <Label>Tagline</Label>
                <Input value={draft.tagline || ''} onChange={(e) => setDraft({ ...draft, tagline: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>About Description</Label>
                <Textarea rows={3} value={draft.description || ''} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Live Sticky Phone Preview */}
        <div className="lg:col-span-5 lg:sticky lg:top-20">
          <div className="mx-auto max-w-[380px]">
            <p className="mb-2 text-center text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Live Mobile Preview
            </p>
            <div className="rounded-[28px] border-[6px] border-zinc-900 dark:border-zinc-700 bg-zinc-900 p-1 shadow-elevated">
              <div className="max-h-[700px] overflow-y-auto rounded-[22px] bg-white">
                <DigitalProfileView business={draft} services={services} compactPreview />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
