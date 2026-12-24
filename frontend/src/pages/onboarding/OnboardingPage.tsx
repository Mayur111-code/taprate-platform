import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Rocket } from 'lucide-react';
import { BrandLogo, SEOHead } from '@/components/common/Shared';
import { Button } from '@/components/ui/button';
import { Input, Textarea, Label, Select } from '@/components/ui/input';
import { ImageUploadField } from '@/components/common/ImageUploadField';
import { DigitalProfileView } from '@/components/business/DigitalProfileView';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';
import { BUSINESS_CATEGORIES, INDIAN_STATES, type Business } from '@/lib/types';

const STEPS = [
  { num: 1, title: 'Business Info' },
  { num: 2, title: 'Location' },
  { num: 3, title: 'Social Links' },
  { num: 4, title: 'Branding' },
  { num: 5, title: 'Google Profile' },
  { num: 6, title: 'Preview & Publish' },
];

const BRAND_COLORS = ['#4F46E5', '#09090B', '#0F766E', '#2563EB', '#B45309', '#BE123C', '#15803D'];

export function OnboardingPage() {
  const { business, setBusiness } = useAuth();
  const { success, error } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<Partial<Business>>({
    name: '',
    category: BUSINESS_CATEGORIES[0],
    tagline: '',
    description: '',
    phone: '',
    email: '',
    location: { address: '', city: '', state: 'Maharashtra', pincode: '', googleMapsUrl: '' },
    socialLinks: { whatsapp: '', instagram: '', facebook: '', website: '' },
    branding: {
      logo: { url: '', fileId: '' },
      coverImage: { url: '', fileId: '' },
      primaryColor: '#4F46E5',
      accentColor: '#18181B',
      buttonStyle: 'rounded',
      themeVariant: 'clean',
      hidePlatformBranding: false,
    },
    googleBusiness: { profileUrl: '', reviewUrl: '' },
  });

  useEffect(() => {
    if (business) {
      setDraft({
        name: business.name || '',
        slug: business.slug,
        category: business.category || BUSINESS_CATEGORIES[0],
        tagline: business.tagline || '',
        description: business.description || '',
        phone: business.phone || '',
        email: business.email || '',
        location: { ...business.location },
        socialLinks: { ...business.socialLinks },
        branding: { ...business.branding },
        googleBusiness: { ...business.googleBusiness },
        openingHours: business.openingHours,
      });
      setStep(Math.min(6, Math.max(1, business.onboarding?.currentStep || 1)));
    }
  }, [business]);

  const saveProgress = async (nextStep: number, complete = false) => {
    setSaving(true);
    try {
      const res = await api.patch<{ data: { business: Business } }>('/business/me', {
        name: draft.name,
        category: draft.category,
        tagline: draft.tagline,
        description: draft.description,
        phone: draft.phone,
        email: draft.email,
        location: draft.location,
        socialLinks: draft.socialLinks,
        branding: {
          logo: draft.branding?.logo,
          coverImage: draft.branding?.coverImage,
          primaryColor: draft.branding?.primaryColor,
          buttonStyle: draft.branding?.buttonStyle,
        },
        googleBusiness: draft.googleBusiness,
        onboarding: { currentStep: nextStep, completed: complete },
        ...(complete ? { isPublished: true } : {}),
      });
      setBusiness(res.data.business);
      if (complete) {
        success('Your business profile is live!', `Published at /b/${res.data.business.slug}`);
        navigate('/dashboard', { replace: true });
      } else {
        setStep(nextStep);
      }
    } catch (err: any) {
      error('Could not save step', err?.message || 'Please check your fields.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <SEOHead title="Setup Your Business — TAPRATE" />

      <header className="border-b border-border bg-card">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 h-14 flex items-center justify-between">
          <BrandLogo size="sm" />
          <span className="text-xs font-medium text-muted-foreground">Step {step} of 6</span>
        </div>
      </header>

      <main className="flex-1 mx-auto max-w-5xl w-full px-4 sm:px-6 py-8">
        {/* Stepper */}
        <div className="mb-8 flex items-center gap-2 overflow-x-auto pb-2">
          {STEPS.map((s) => {
            const done = step > s.num;
            const active = step === s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => setStep(s.num)}
                className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'border-primary bg-primary/10 text-primary'
                    : done
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border-border bg-card text-muted-foreground'
                }`}
              >
                <span className="flex h-4 w-4 items-center justify-center rounded-full text-[10px] bg-current/10">
                  {done ? <Check className="h-2.5 w-2.5" /> : s.num}
                </span>
                {s.title}
              </button>
            );
          })}
        </div>

        <div className={`grid gap-6 ${step === 6 ? 'grid-cols-1 lg:grid-cols-12' : 'max-w-2xl mx-auto'}`}>
          <div className={step === 6 ? 'lg:col-span-6' : ''}>
            <div className="rounded-2xl border border-border bg-card p-6 shadow-card space-y-5">
              {step === 1 && (
                <>
                  <div>
                    <h1 className="text-lg font-semibold">Tell us about your business</h1>
                    <p className="text-xs text-muted-foreground mt-1">This information appears at the top of your digital profile.</p>
                  </div>
                  <div className="space-y-3.5">
                    <div className="space-y-1.5">
                      <Label>Business Name</Label>
                      <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Category</Label>
                      <Select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
                        {BUSINESS_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Short Tagline</Label>
                      <Input placeholder="e.g., Haircuts, skin rituals & bridal styling in Pune" value={draft.tagline} onChange={(e) => setDraft({ ...draft, tagline: e.target.value })} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Description</Label>
                      <Textarea placeholder="Tell customers what makes your business special..." value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label>Contact Number</Label>
                        <Input placeholder="+91 98230 11223" value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Business Email</Label>
                        <Input type="email" placeholder="hello@business.in" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} />
                      </div>
                    </div>
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <div>
                    <h1 className="text-lg font-semibold">Business Location</h1>
                    <p className="text-xs text-muted-foreground mt-1">Help walk-in customers find you quickly on Google Maps.</p>
                  </div>
                  <div className="space-y-3.5">
                    <div className="space-y-1.5">
                      <Label>Full Street Address</Label>
                      <Textarea rows={2} value={draft.location?.address || ''} onChange={(e) => setDraft({ ...draft, location: { ...draft.location!, address: e.target.value } })} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <Label>City</Label>
                        <Input value={draft.location?.city || ''} onChange={(e) => setDraft({ ...draft, location: { ...draft.location!, city: e.target.value } })} />
                      </div>
                      <div className="space-y-1.5">
                        <Label>State</Label>
                        <Select value={draft.location?.state || 'Maharashtra'} onChange={(e) => setDraft({ ...draft, location: { ...draft.location!, state: e.target.value } })}>
                          {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label>Pincode</Label>
                        <Input value={draft.location?.pincode || ''} onChange={(e) => setDraft({ ...draft, location: { ...draft.location!, pincode: e.target.value } })} placeholder="411001" />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Google Maps URL</Label>
                      <Input placeholder="https://maps.google.com/?q=..." value={draft.location?.googleMapsUrl || ''} onChange={(e) => setDraft({ ...draft, location: { ...draft.location!, googleMapsUrl: e.target.value } })} />
                    </div>
                  </div>
                </>
              )}

              {step === 3 && (
                <>
                  <div>
                    <h1 className="text-lg font-semibold">Social & Contact Links</h1>
                    <p className="text-xs text-muted-foreground mt-1">Leave blank any link you don’t use yet.</p>
                  </div>
                  <div className="space-y-3.5">
                    <div className="space-y-1.5">
                      <Label>WhatsApp Number (with country code)</Label>
                      <Input placeholder="919823011223" value={draft.socialLinks?.whatsapp || ''} onChange={(e) => setDraft({ ...draft, socialLinks: { ...draft.socialLinks!, whatsapp: e.target.value } })} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Instagram URL</Label>
                      <Input placeholder="https://instagram.com/yourbusiness" value={draft.socialLinks?.instagram || ''} onChange={(e) => setDraft({ ...draft, socialLinks: { ...draft.socialLinks!, instagram: e.target.value } })} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Facebook URL</Label>
                      <Input placeholder="https://facebook.com/yourbusiness" value={draft.socialLinks?.facebook || ''} onChange={(e) => setDraft({ ...draft, socialLinks: { ...draft.socialLinks!, facebook: e.target.value } })} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Website URL</Label>
                      <Input placeholder="https://yourbusiness.in" value={draft.socialLinks?.website || ''} onChange={(e) => setDraft({ ...draft, socialLinks: { ...draft.socialLinks!, website: e.target.value } })} />
                    </div>
                  </div>
                </>
              )}

              {step === 4 && (
                <>
                  <div>
                    <h1 className="text-lg font-semibold">Business Branding</h1>
                    <p className="text-xs text-muted-foreground mt-1">Upload via ImageKit and pick a brand accent colour.</p>
                  </div>
                  <div className="space-y-5">
                    <ImageUploadField
                      label="Business Logo"
                      category="logos"
                      value={draft.branding?.logo}
                      onChange={(asset) => setDraft({ ...draft, branding: { ...draft.branding!, logo: asset } })}
                      helperText="Square PNG/JPG recommended."
                    />
                    <ImageUploadField
                      label="Cover Image"
                      category="covers"
                      aspect="wide"
                      value={draft.branding?.coverImage}
                      onChange={(asset) => setDraft({ ...draft, branding: { ...draft.branding!, coverImage: asset } })}
                      helperText="Landscape banner (e.g., 1200×500)."
                    />
                    <div className="space-y-2">
                      <Label>Brand Accent Colour</Label>
                      <div className="flex flex-wrap items-center gap-2">
                        {BRAND_COLORS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => setDraft({ ...draft, branding: { ...draft.branding!, primaryColor: hex } })}
                            className={`h-8 w-8 rounded-full border-2 transition-transform ${
                              draft.branding?.primaryColor === hex ? 'border-foreground scale-110' : 'border-transparent'
                            }`}
                            style={{ backgroundColor: hex }}
                            aria-label={`Select color ${hex}`}
                          />
                        ))}
                        <Input
                          type="color"
                          value={draft.branding?.primaryColor || '#4F46E5'}
                          onChange={(e) => setDraft({ ...draft, branding: { ...draft.branding!, primaryColor: e.target.value } })}
                          className="h-8 w-12 p-1 cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}

              {step === 5 && (
                <>
                  <div>
                    <h1 className="text-lg font-semibold">Google Business Information</h1>
                    <p className="text-xs text-muted-foreground mt-1">
                      Connect your Google Review link. It will be shown equally to all customers regardless of rating (no review gating).
                    </p>
                  </div>
                  <div className="space-y-3.5">
                    <div className="space-y-1.5">
                      <Label>Google Business Profile URL</Label>
                      <Input placeholder="https://g.page/r/your-business" value={draft.googleBusiness?.profileUrl || ''} onChange={(e) => setDraft({ ...draft, googleBusiness: { ...draft.googleBusiness!, profileUrl: e.target.value } })} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Direct Google Review URL</Label>
                      <Input placeholder="https://g.page/r/your-business/review" value={draft.googleBusiness?.reviewUrl || ''} onChange={(e) => setDraft({ ...draft, googleBusiness: { ...draft.googleBusiness!, reviewUrl: e.target.value } })} />
                      <p className="text-[11px] text-muted-foreground">Tip: Copy this from Google Business Profile → “Ask for reviews”.</p>
                    </div>
                  </div>
                </>
              )}

              {step === 6 && (
                <>
                  <div>
                    <h1 className="text-lg font-semibold">Ready to publish!</h1>
                    <p className="text-xs text-muted-foreground mt-1">
                      Preview your mobile business page on the right. You can edit any detail anytime from your dashboard.
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Public Profile URL</span>
                      <span className="font-mono font-medium text-foreground">/b/{draft.slug}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Category</span>
                      <span className="font-medium text-foreground">{draft.category}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">City</span>
                      <span className="font-medium text-foreground">{draft.location?.city || '—'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Google Review Link</span>
                      <span className="font-medium text-foreground">{draft.googleBusiness?.reviewUrl ? 'Connected' : 'Optional (can add later)'}</span>
                    </div>
                  </div>
                </>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-border">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={step === 1 || saving}
                  onClick={() => setStep((s) => Math.max(1, s - 1))}
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back
                </Button>

                {step < 6 ? (
                  <Button type="button" variant="primary" size="sm" loading={saving} onClick={() => saveProgress(step + 1)}>
                    Save & Continue
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                ) : (
                  <Button type="button" variant="primary" loading={saving} onClick={() => saveProgress(6, true)}>
                    <Rocket className="h-3.5 w-3.5" />
                    Publish & Go to Dashboard
                  </Button>
                )}
              </div>
            </div>
          </div>

          {step === 6 && (
            <div className="lg:col-span-6">
              <div className="max-w-[380px] mx-auto">
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground text-center mb-2">
                  Live Mobile Preview
                </p>
                <div className="overflow-hidden rounded-2xl border border-border shadow-card">
                  <DigitalProfileView business={draft} compactPreview />
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
