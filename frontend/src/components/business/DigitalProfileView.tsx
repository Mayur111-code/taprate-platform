import React from 'react';
import {
  Phone,
  MessageCircle,
  MapPin,
  Instagram,
  Facebook,
  Globe,
  Clock,
  Star,
  MessageSquareHeart,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import type { Business, ServiceItem } from '@/lib/types';
import { buildWhatsappUrl, cn, formatINR, getInitials, isOpenNow } from '@/lib/utils';

export type PublicEventType =
  | 'whatsapp_click'
  | 'phone_click'
  | 'instagram_click'
  | 'facebook_click'
  | 'website_click'
  | 'maps_click'
  | 'google_review_click';

interface DigitalProfileViewProps {
  business: Partial<Business>;
  services?: ServiceItem[];
  onTrackEvent?: (eventType: PublicEventType) => void;
  onOpenFeedback?: () => void;
  compactPreview?: boolean;
}

export function DigitalProfileView({
  business,
  services = [],
  onTrackEvent,
  onOpenFeedback,
  compactPreview = false,
}: DigitalProfileViewProps) {
  const primary = business.branding?.primaryColor || '#4F46E5';
  const btnStyle = business.branding?.buttonStyle || 'rounded';
  const variant = business.branding?.themeVariant || 'clean';
  const hideBranding = Boolean(business.branding?.hidePlatformBranding);
  const openStatus = isOpenNow(business.openingHours);

  const btnRadius = btnStyle === 'pill' ? 'rounded-full' : btnStyle === 'sharp' ? 'rounded-none' : 'rounded-xl';

  const whatsappUrl = business.socialLinks?.whatsapp
    ? buildWhatsappUrl(business.socialLinks.whatsapp, `Hi ${business.name || ''}, I found you on your digital profile.`)
    : '';
  const telUrl = business.phone ? `tel:${business.phone.replace(/\s+/g, '')}` : '';
  const mapsUrl = business.location?.googleMapsUrl || '';
  const igUrl = business.socialLinks?.instagram || '';
  const fbUrl = business.socialLinks?.facebook || '';
  const webUrl = business.socialLinks?.website || '';
  const reviewUrl = business.googleBusiness?.reviewUrl || '';

  const addressLine = [
    business.location?.address,
    business.location?.city,
    business.location?.state,
    business.location?.pincode,
  ]
    .filter(Boolean)
    .join(', ');

  const todayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][
    new Date().getDay()
  ];

  const handleLink = (type: PublicEventType) => {
    onTrackEvent?.(type);
  };

  return (
    <div
      className={cn(
        'w-full mx-auto overflow-hidden text-zinc-900',
        compactPreview
          ? 'rounded-none border-0 shadow-none'
          : 'max-w-[480px] min-h-screen sm:min-h-0 sm:my-6 sm:rounded-2xl sm:border sm:border-zinc-200 sm:shadow-elevated',
        variant === 'tinted' ? 'bg-zinc-50' : 'bg-white'
      )}
    >
      {/* Cover Banner */}
      <div
        className="relative h-36 w-full overflow-hidden"
        style={{
          background: business.branding?.coverImage?.url
            ? undefined
            : `linear-gradient(135deg, ${primary} 0%, ${primary}cc 55%, #18181b 100%)`,
        }}
      >
        {business.branding?.coverImage?.url && (
          <img
            src={business.branding.coverImage.url}
            alt={business.name || 'Business cover'}
            className="h-full w-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
        {business.isDemo && (
          <span className="absolute right-3 top-3 rounded-full bg-black/55 backdrop-blur px-2.5 py-0.5 text-[10px] font-medium text-white">
            Demo Profile
          </span>
        )}
      </div>

      {/* Identity */}
      <div className="px-5 pb-6">
        <div className="relative -mt-10 flex items-end justify-between gap-3">
          <div
            className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border-4 border-white shadow-md text-xl font-semibold text-white shrink-0"
            style={{ backgroundColor: primary }}
          >
            {business.branding?.logo?.url ? (
              <img
                src={business.branding.logo.url}
                alt={business.name || 'Logo'}
                className="h-full w-full object-cover bg-white"
              />
            ) : (
              getInitials(business.name || 'B')
            )}
          </div>
          {openStatus && (
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium border mb-1',
                openStatus.open
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-zinc-200 bg-zinc-50 text-zinc-600'
              )}
            >
              <span className={cn('h-1.5 w-1.5 rounded-full', openStatus.open ? 'bg-emerald-500' : 'bg-zinc-400')} />
              {openStatus.label}
            </span>
          )}
        </div>

        <div className="mt-3">
          <div className="flex items-center gap-1.5">
            <h1 className="text-xl font-semibold tracking-tight text-zinc-950">
              {business.name || 'Your Business Name'}
            </h1>
            <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: primary }} />
          </div>
          <p className="text-xs font-medium text-zinc-500 mt-0.5">
            {business.category || 'Local Business'}
            {business.location?.city ? ` · ${business.location.city}` : ''}
          </p>
          {business.tagline && (
            <p className="mt-2 text-sm font-medium text-zinc-800 leading-snug">{business.tagline}</p>
          )}
          {business.description && (
            <p className="mt-1.5 text-xs text-zinc-600 leading-relaxed">{business.description}</p>
          )}
        </div>

        {/* Primary Action Row */}
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          {telUrl && (
            <a
              href={telUrl}
              onClick={() => handleLink('phone_click')}
              className={cn(
                'flex h-10 items-center justify-center gap-2 text-xs font-medium text-white shadow-sm transition-opacity hover:opacity-90',
                btnRadius
              )}
              style={{ backgroundColor: primary }}
            >
              <Phone className="h-3.5 w-3.5" />
              Call Now
            </a>
          )}
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => handleLink('whatsapp_click')}
              className={cn(
                'flex h-10 items-center justify-center gap-2 border border-zinc-200 bg-white text-xs font-medium text-zinc-900 shadow-sm hover:bg-zinc-50 transition-colors',
                btnRadius
              )}
            >
              <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
              WhatsApp
            </a>
          )}
        </div>

        {/* Quick Links Stack */}
        <div className="mt-3 space-y-2">
          {mapsUrl && (
            <a
              href={mapsUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => handleLink('maps_click')}
              className={cn(
                'flex items-center justify-between border border-zinc-200 bg-white px-3.5 py-2.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 transition-colors',
                btnRadius
              )}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <MapPin className="h-4 w-4 text-zinc-500 shrink-0" />
                <span className="truncate">{addressLine || 'Open in Google Maps'}</span>
              </span>
              <ExternalLink className="h-3.5 w-3.5 text-zinc-400 shrink-0 ml-2" />
            </a>
          )}

          {(igUrl || fbUrl || webUrl) && (
            <div className="flex gap-2">
              {igUrl && (
                <a
                  href={igUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => handleLink('instagram_click')}
                  className={cn(
                    'flex-1 flex items-center justify-center gap-1.5 border border-zinc-200 bg-white py-2.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 transition-colors',
                    btnRadius
                  )}
                >
                  <Instagram className="h-3.5 w-3.5 text-zinc-600" />
                  Instagram
                </a>
              )}
              {fbUrl && (
                <a
                  href={fbUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => handleLink('facebook_click')}
                  className={cn(
                    'flex-1 flex items-center justify-center gap-1.5 border border-zinc-200 bg-white py-2.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 transition-colors',
                    btnRadius
                  )}
                >
                  <Facebook className="h-3.5 w-3.5 text-zinc-600" />
                  Facebook
                </a>
              )}
              {webUrl && (
                <a
                  href={webUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => handleLink('website_click')}
                  className={cn(
                    'flex-1 flex items-center justify-center gap-1.5 border border-zinc-200 bg-white py-2.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 transition-colors',
                    btnRadius
                  )}
                >
                  <Globe className="h-3.5 w-3.5 text-zinc-600" />
                  Website
                </a>
              )}
            </div>
          )}
        </div>

        {/* Independent Feedback & Google Review CTAs (Policy-Compliant: always both shown!) */}
        <div className="mt-5 rounded-xl border border-zinc-200 bg-zinc-50/80 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-900">Share your experience</span>
            <span className="text-[10px] text-zinc-500">All feedback welcome</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenFeedback}
              className={cn(
                'flex h-9 items-center justify-center gap-1.5 border border-zinc-200 bg-white text-xs font-medium text-zinc-900 hover:bg-zinc-100 transition-colors',
                btnRadius
              )}
            >
              <MessageSquareHeart className="h-3.5 w-3.5" style={{ color: primary }} />
              Private Feedback
            </button>
            {reviewUrl ? (
              <a
                href={reviewUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => handleLink('google_review_click')}
                className={cn(
                  'flex h-9 items-center justify-center gap-1.5 border border-zinc-200 bg-white text-xs font-medium text-zinc-900 hover:bg-zinc-100 transition-colors',
                  btnRadius
                )}
              >
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                Review on Google
              </a>
            ) : (
              <span className="flex h-9 items-center justify-center text-[11px] text-zinc-400 border border-dashed border-zinc-200 rounded-xl">
                Google Review link unset
              </span>
            )}
          </div>
        </div>

        {/* Services & Pricing */}
        {services.length > 0 && (
          <div className="mt-6">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
              Services & Pricing
            </h2>
            <div className="divide-y divide-zinc-100 rounded-xl border border-zinc-200 bg-white overflow-hidden">
              {services.map((svc) => (
                <div key={svc._id} className="flex items-start justify-between gap-3 p-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    {svc.image?.url && (
                      <img
                        src={svc.image.url}
                        alt={svc.name}
                        className="h-10 w-10 rounded-lg object-cover border border-zinc-100 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-zinc-900">{svc.name}</p>
                      {svc.description && (
                        <p className="mt-0.5 text-[11px] text-zinc-500 line-clamp-2">{svc.description}</p>
                      )}
                      {svc.durationMinutes ? (
                        <span className="mt-1 inline-block text-[10px] text-zinc-400">
                          {svc.durationMinutes} min
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-semibold tabular-nums text-zinc-900">
                      {svc.priceType === 'free'
                        ? 'Free'
                        : svc.priceType === 'starting'
                        ? `From ${formatINR(svc.price)}`
                        : svc.priceType === 'range' && svc.maxPrice
                        ? `${formatINR(svc.price)} – ${formatINR(svc.maxPrice)}`
                        : formatINR(svc.price)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Opening Hours */}
        {business.openingHours && business.openingHours.length > 0 && (
          <div className="mt-6">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3 flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              Opening Hours
            </h2>
            <div className="rounded-xl border border-zinc-200 bg-white divide-y divide-zinc-100 px-3.5">
              {business.openingHours.map((h) => (
                <div
                  key={h.day}
                  className={cn(
                    'flex items-center justify-between py-2 text-xs',
                    h.day === todayName ? 'font-semibold text-zinc-950' : 'text-zinc-600'
                  )}
                >
                  <span>{h.day}</span>
                  <span className="tabular-nums">
                    {h.closed ? <span className="text-zinc-400">Closed</span> : `${h.open} – ${h.close}`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        {!hideBranding && (
          <div className="mt-6 pt-4 border-t border-zinc-100 text-center">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-zinc-600 transition-colors"
            >
              Powered by <span className="font-semibold text-zinc-600">TAPRATE</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
