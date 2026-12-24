import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Star, CheckCircle2, ArrowLeft, Loader2, ExternalLink } from 'lucide-react';
import { api } from '@/lib/api';
import { getVisitorSessionId } from '@/lib/utils';
import type { Business, ServiceItem } from '@/lib/types';
import { DigitalProfileView, type PublicEventType } from '@/components/business/DigitalProfileView';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Input, Textarea, Label } from '@/components/ui/input';
import { StarRating, SEOHead } from '@/components/common/Shared';

const RATING_LABELS = ['', 'Poor', 'Fair', 'Okay', 'Good', 'Great'];

export function PublicProfilePage() {
  const { slug } = useParams();
  const [business, setBusiness] = useState<Business | null>(null);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Feedback modal state
  const [fbOpen, setFbOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [message, setMessage] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerContact, setCustomerContact] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [fbError, setFbError] = useState('');

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    const sid = getVisitorSessionId();
    api
      .get<{ data: { business: Business; services: ServiceItem[] } }>(
        `/public/profiles/${encodeURIComponent(slug)}?sid=${sid}`,
        true
      )
      .then((res) => {
        setBusiness(res.data.business);
        setServices(res.data.services);
        setErrorMsg('');
      })
      .catch((err) => {
        setErrorMsg(err?.message || 'This business profile could not be found.');
      })
      .finally(() => setLoading(false));
  }, [slug]);

  const trackEvent = (eventType: PublicEventType) => {
    if (!business) return;
    api
      .post(
        '/public/events',
        { slug: business.slug, eventType, source: 'profile', sessionId: getVisitorSessionId() },
        true
      )
      .catch(() => {});
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!business) return;
    if (rating < 1) {
      setFbError('Please choose a rating from 1 to 5 stars.');
      return;
    }
    setSubmitting(true);
    setFbError('');
    try {
      await api.post(
        `/public/profiles/${business.slug}/feedback`,
        {
          rating,
          message,
          customerName,
          customerContact,
          source: 'profile',
          sessionId: getVisitorSessionId(),
        },
        true
      );
      setSubmitted(true);
    } catch (err: any) {
      setFbError(err?.message || 'Could not submit feedback. Please try again.');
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
        <h1 className="text-lg font-semibold text-zinc-900">Profile unavailable</h1>
        <p className="mt-1 text-xs text-zinc-500 max-w-sm">{errorMsg}</p>
        <Link to="/" className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to TAPRATE
        </Link>
      </div>
    );
  }

  const reviewUrl = business.googleBusiness?.reviewUrl || '';

  return (
    <div className="min-h-screen bg-zinc-100/70 sm:py-4">
      <SEOHead
        title={`${business.name} — ${business.category} | TAPRATE`}
        description={business.tagline || business.description || `Connect with ${business.name}.`}
      />

      <DigitalProfileView
        business={business}
        services={services}
        onTrackEvent={trackEvent}
        onOpenFeedback={() => {
          setSubmitted(false);
          setFbError('');
          setFbOpen(true);
        }}
      />

      <Modal
        open={fbOpen}
        onClose={() => setFbOpen(false)}
        title={submitted ? 'Thank you for your feedback' : `How was your experience at ${business.name}?`}
        description={submitted ? 'Your private note has been delivered directly to the business team.' : 'Your feedback helps this business improve.'}
      >
        {submitted ? (
          <div className="text-center py-3 space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <p className="text-xs text-muted-foreground max-w-xs mx-auto leading-relaxed">
              We genuinely appreciate you taking a moment to share your thoughts.
            </p>
            {/* Always shown identically regardless of rating — strictly no review gating */}
            {reviewUrl && (
              <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-2.5">
                <p className="text-xs font-medium text-foreground">
                  Would you also like to share a public review on Google?
                </p>
                <a
                  href={reviewUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackEvent('google_review_click')}
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 text-xs font-medium text-foreground hover:bg-muted transition-colors"
                >
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  Leave a Google Review (Optional)
                  <ExternalLink className="h-3 w-3 text-muted-foreground" />
                </a>
              </div>
            )}
            <Button variant="outline" size="sm" onClick={() => setFbOpen(false)}>
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmitFeedback} className="space-y-4">
            <div className="flex flex-col items-center gap-2 py-2 rounded-xl bg-muted/40 border border-border">
              <StarRating value={rating} onChange={setRating} size="lg" />
              <span className="text-xs font-medium text-muted-foreground">
                {rating > 0 ? `${rating}/5 · ${RATING_LABELS[rating]}` : 'Tap a star to rate'}
              </span>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fb-msg">Private feedback (optional)</Label>
              <Textarea
                id="fb-msg"
                placeholder="Tell the team what went well or what could be better..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={1500}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="fb-name">Name (optional)</Label>
                <Input
                  id="fb-name"
                  placeholder="Your name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fb-contact">Phone or email (optional)</Label>
                <Input
                  id="fb-contact"
                  placeholder="For follow-up if needed"
                  value={customerContact}
                  onChange={(e) => setCustomerContact(e.target.value)}
                />
              </div>
            </div>

            {fbError && <p className="text-xs text-rose-600">{fbError}</p>}

            <Button type="submit" variant="primary" className="w-full" loading={submitting}>
              Submit Private Feedback
            </Button>

            {/* Independent Google Review option ALWAYS visible regardless of chosen rating */}
            {reviewUrl && (
              <div className="pt-3 border-t border-border text-center space-y-2">
                <p className="text-[11px] text-muted-foreground">
                  Prefer leaving a public review? This option is open to everyone regardless of rating.
                </p>
                <a
                  href={reviewUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackEvent('google_review_click')}
                  className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-muted transition-colors"
                >
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  Review on Google
                  <ExternalLink className="h-3 w-3 text-muted-foreground" />
                </a>
              </div>
            )}
          </form>
        )}
      </Modal>
    </div>
  );
}
