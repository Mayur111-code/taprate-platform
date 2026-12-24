import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Star,
  ExternalLink,
  CheckCircle2,
  Loader2,
  Phone,
  MessageCircle,
  ArrowRight,
  MapPin,
} from 'lucide-react';
import { api } from '@/lib/api';
import { buildWhatsappUrl, cn, getInitials, getVisitorSessionId } from '@/lib/utils';
import type { Business } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input, Textarea, Label } from '@/components/ui/input';
import { SEOHead } from '@/components/common/Shared';

const EMOJIS = [
  { rating: 1, emoji: '😞', label: 'Poor' },
  { rating: 2, emoji: '😕', label: 'Fair' },
  { rating: 3, emoji: '😐', label: 'Okay' },
  { rating: 4, emoji: '🙂', label: 'Good' },
  { rating: 5, emoji: '😄', label: 'Loved it' },
];

export function QrLandingPage() {
  const { code } = useParams();
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [business, setBusiness] = useState<Business | null>(null);
  const [qrMeta, setQrMeta] = useState<{ code: string; name: string; locationLabel: string; targetMode: string } | null>(null);

  const [rating, setRating] = useState<number>(0);
  const [message, setMessage] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerContact, setCustomerContact] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!code) return;
    setLoading(true);
    const sid = getVisitorSessionId();
    api
      .get<{ data: { qr: any; business: Business } }>(
        `/public/qr/${encodeURIComponent(code)}?sid=${sid}`,
        true
      )
      .then((res) => {
        setBusiness(res.data.business);
        setQrMeta(res.data.qr);
        setErrorMsg('');
      })
      .catch((err) => {
        setErrorMsg(err?.message || 'This QR code is unavailable.');
      })
      .finally(() => setLoading(false));
  }, [code]);

  const track = (eventType: string) => {
    if (!business) return;
    api
      .post(
        '/public/events',
        { slug: business.slug, qrCodeKey: qrMeta?.code, eventType, source: 'qr', sessionId: getVisitorSessionId() },
        true
      )
      .catch(() => {});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!business) return;
    if (rating < 1) {
      setFormError('Please select a rating before submitting.');
      return;
    }
    setSubmitting(true);
    setFormError('');
    try {
      await api.post(
        `/public/profiles/${business.slug}/feedback`,
        {
          rating,
          message,
          customerName,
          customerContact,
          qrCodeKey: qrMeta?.code,
          source: 'qr',
          sessionId: getVisitorSessionId(),
        },
        true
      );
      setSubmitted(true);
    } catch (err: any) {
      setFormError(err?.message || 'Unable to submit feedback right now.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50">
        <Loader2 className="h-5 w-5 animate-spin text-zinc-400" />
      </div>
    );
  }

  if (errorMsg || !business) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-50 p-6 text-center">
        <h1 className="text-lg font-semibold text-zinc-900">QR Code Unavailable</h1>
        <p className="mt-1.5 text-xs text-zinc-500 max-w-xs">{errorMsg}</p>
        <Link to="/" className="mt-4 text-xs font-medium text-indigo-600 hover:underline">
          Visit TAPRATE
        </Link>
      </div>
    );
  }

  const primary = business.branding?.primaryColor || '#4F46E5';
  const reviewUrl = business.googleBusiness?.reviewUrl || '';
  const waUrl = business.socialLinks?.whatsapp
    ? buildWhatsappUrl(business.socialLinks.whatsapp, `Hi ${business.name}, reaching out after my visit.`)
    : '';

  return (
    <div className="min-h-screen bg-zinc-100/80 px-4 py-6 sm:py-10 flex flex-col items-center">
      <SEOHead title={`Rate & Connect · ${business.name}`} description={`Share feedback or connect with ${business.name}.`} />

      <div className="w-full max-w-[440px] rounded-2xl border border-zinc-200 bg-white shadow-elevated overflow-hidden">
        <div className="h-1.5 w-full" style={{ backgroundColor: primary }} />

        {/* Header */}
        <div className="px-6 pt-6 pb-4 text-center border-b border-zinc-100">
          <div
            className="mx-auto flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl text-white text-base font-semibold shadow-sm"
            style={{ backgroundColor: primary }}
          >
            {business.branding?.logo?.url ? (
              <img src={business.branding.logo.url} alt={business.name} className="h-full w-full object-cover bg-white" />
            ) : (
              getInitials(business.name)
            )}
          </div>
          <h1 className="mt-3 text-lg font-semibold tracking-tight text-zinc-950">{business.name}</h1>
          <p className="text-xs text-zinc-500">
            {business.category}
            {qrMeta?.name ? ` · ${qrMeta.name}` : ''}
          </p>
        </div>

        <div className="p-6">
          {submitted ? (
            <div className="text-center space-y-4 py-2">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-zinc-950">Thank you for your feedback!</h2>
                <p className="mt-1 text-xs text-zinc-500 leading-relaxed">
                  Your private message was sent directly to the {business.name} team so they can serve you better.
                </p>
              </div>

              {/* Independent Google Review CTA — always shown equally for ALL ratings */}
              {reviewUrl && (
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 space-y-2">
                  <p className="text-xs font-medium text-zinc-800">Want to share your experience publicly?</p>
                  <a
                    href={reviewUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => track('google_review_click')}
                    className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 text-xs font-medium text-zinc-900 hover:bg-zinc-50 transition-colors"
                  >
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    Leave a Google Review (Optional)
                    <ExternalLink className="h-3 w-3 text-zinc-400" />
                  </a>
                </div>
              )}

              <Link
                to={`/b/${business.slug}?src=qr`}
                className="inline-flex items-center gap-1.5 text-xs font-medium hover:underline"
                style={{ color: primary }}
              >
                Explore full business profile
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="text-center">
                <h2 className="text-base font-semibold text-zinc-950">How was your experience?</h2>
                <p className="mt-0.5 text-xs text-zinc-500">Tap a rating below to share private feedback.</p>
              </div>

              {/* 1–5 Emoji/Star Rating Picker */}
              <div className="grid grid-cols-5 gap-2">
                {EMOJIS.map((item) => {
                  const active = rating === item.rating;
                  return (
                    <button
                      key={item.rating}
                      type="button"
                      onClick={() => {
                        setRating(item.rating);
                        setFormError('');
                      }}
                      className={cn(
                        'flex flex-col items-center gap-1 rounded-xl border py-2.5 px-1 transition-all',
                        active
                          ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500 scale-[1.03]'
                          : 'border-zinc-200 bg-white hover:bg-zinc-50'
                      )}
                    >
                      <span className="text-2xl leading-none" role="img" aria-label={item.label}>
                        {item.emoji}
                      </span>
                      <span className="text-[10px] font-medium text-zinc-600">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Feedback fields appear smoothly after selecting OR remain accessible */}
              <div className="space-y-3 pt-1">
                <div className="space-y-1">
                  <Label htmlFor="qr-msg" className="text-zinc-700">Your message (optional)</Label>
                  <Textarea
                    id="qr-msg"
                    rows={3}
                    placeholder="Share anything we did well or can improve..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="bg-white text-zinc-900 border-zinc-200"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <Label htmlFor="qr-name" className="text-zinc-700">Name (optional)</Label>
                    <Input
                      id="qr-name"
                      placeholder="Your name"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="bg-white text-zinc-900 border-zinc-200"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="qr-contact" className="text-zinc-700">Phone / email</Label>
                    <Input
                      id="qr-contact"
                      placeholder="Optional"
                      value={customerContact}
                      onChange={(e) => setCustomerContact(e.target.value)}
                      className="bg-white text-zinc-900 border-zinc-200"
                    />
                  </div>
                </div>
              </div>

              {formError && <p className="text-xs text-rose-600">{formError}</p>}

              <Button
                type="submit"
                loading={submitting}
                className="w-full h-10 text-white hover:opacity-90"
                style={{ backgroundColor: primary }}
              >
                Send Private Feedback
              </Button>

              {/* IMPORTANT GOOGLE POLICY COMPLIANCE:
                  Google Review button is ALWAYS visible and identical to ALL customers,
                  regardless of selected rating (0, 1, 2, 3, 4, or 5). */}
              {reviewUrl && (
                <div className="pt-4 border-t border-zinc-100 space-y-2 text-center">
                  <p className="text-[11px] text-zinc-500">
                    Or leave a public review on Google — open to every customer.
                  </p>
                  <a
                    href={reviewUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => track('google_review_click')}
                    className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-4 text-xs font-medium text-zinc-900 hover:bg-zinc-100 transition-colors"
                  >
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    Review us on Google
                    <ExternalLink className="h-3 w-3 text-zinc-400" />
                  </a>
                </div>
              )}
            </form>
          )}
        </div>

        {/* Quick business links strip */}
        <div className="border-t border-zinc-100 bg-zinc-50 px-4 py-3 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5">
            {business.phone && (
              <a
                href={`tel:${business.phone}`}
                onClick={() => track('phone_click')}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100"
                aria-label="Call business"
              >
                <Phone className="h-3.5 w-3.5" />
              </a>
            )}
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => track('whatsapp_click')}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-emerald-600 hover:bg-zinc-100"
                aria-label="WhatsApp business"
              >
                <MessageCircle className="h-3.5 w-3.5" />
              </a>
            )}
            {business.location?.googleMapsUrl && (
              <a
                href={business.location.googleMapsUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => track('maps_click')}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100"
                aria-label="Directions"
              >
                <MapPin className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
          <Link
            to={`/b/${business.slug}?src=qr`}
            className="inline-flex items-center gap-1 font-medium text-zinc-700 hover:text-zinc-950"
          >
            Full profile
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {!business.branding?.hidePlatformBranding && (
        <p className="mt-4 text-[11px] text-zinc-400">
          Powered by <Link to="/" className="font-medium text-zinc-600 hover:underline">TAPRATE</Link>
        </p>
      )}
    </div>
  );
}
