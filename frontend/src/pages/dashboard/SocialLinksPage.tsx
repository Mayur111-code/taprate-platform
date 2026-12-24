import React, { useEffect, useState } from 'react';
import { Save, MessageCircle, Instagram, Facebook, Globe, MapPin, Star } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import type { Business } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { PageHeader, SEOHead } from '@/components/common/Shared';

export function SocialLinksPage() {
  const { business, setBusiness } = useAuth();
  const { success, error } = useToast();
  const [social, setSocial] = useState({ whatsapp: '', instagram: '', facebook: '', website: '' });
  const [mapsUrl, setMapsUrl] = useState('');
  const [reviewUrl, setReviewUrl] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (business) {
      setSocial({
        whatsapp: business.socialLinks?.whatsapp || '',
        instagram: business.socialLinks?.instagram || '',
        facebook: business.socialLinks?.facebook || '',
        website: business.socialLinks?.website || '',
      });
      setMapsUrl(business.location?.googleMapsUrl || '');
      setReviewUrl(business.googleBusiness?.reviewUrl || '');
    }
  }, [business]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.patch<{ data: { business: Business } }>('/business/me', {
        socialLinks: social,
        location: { ...business?.location, googleMapsUrl: mapsUrl },
        googleBusiness: { ...business?.googleBusiness, reviewUrl },
      });
      setBusiness(res.data.business);
      success('Links updated successfully');
    } catch (err: any) {
      error('Could not save links', err?.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-3xl">
      <SEOHead title="Social Links — TAPRATE" />
      <PageHeader
        title="Social Links"
        description="Every link button tracks click engagement in your analytics dashboard automatically."
        actions={
          <Button type="submit" variant="primary" size="sm" loading={saving}>
            <Save className="h-3.5 w-3.5" /> Save Links
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Connected Channels</CardTitle>
          <CardDescription>Leave any field empty to hide that button on your public profile.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5"><MessageCircle className="h-3.5 w-3.5 text-emerald-600" /> WhatsApp Number (with 91 country code)</Label>
            <Input placeholder="919823011223" value={social.whatsapp} onChange={(e) => setSocial({ ...social, whatsapp: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5"><Instagram className="h-3.5 w-3.5" /> Instagram URL</Label>
            <Input placeholder="https://instagram.com/yourbusiness" value={social.instagram} onChange={(e) => setSocial({ ...social, instagram: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5"><Facebook className="h-3.5 w-3.5" /> Facebook URL</Label>
            <Input placeholder="https://facebook.com/yourbusiness" value={social.facebook} onChange={(e) => setSocial({ ...social, facebook: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5"><Globe className="h-3.5 w-3.5" /> Website URL</Label>
            <Input placeholder="https://yourbusiness.in" value={social.website} onChange={(e) => setSocial({ ...social, website: e.target.value })} />
          </div>
          <div className="space-y-1.5 pt-2 border-t border-border">
            <Label className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> Google Maps Directions URL</Label>
            <Input placeholder="https://maps.google.com/?q=..." value={mapsUrl} onChange={(e) => setMapsUrl(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5"><Star className="h-3.5 w-3.5 text-amber-500" /> Google Review URL</Label>
            <Input placeholder="https://g.page/r/your-business/review" value={reviewUrl} onChange={(e) => setReviewUrl(e.target.value)} />
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
