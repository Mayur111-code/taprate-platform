import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  Copy,
  Dumbbell,
  ExternalLink,
  GraduationCap,
  Layers,
  MessageCircle,
  MessageSquareText,
  Phone,
  QrCode,
  Scissors,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Star,
  Stethoscope,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { MarketingLayout } from '@/components/layout/MarketingLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { SEOHead, StarRating } from '@/components/common/Shared';
import {
  AmbientBackdrop,
  AnimatedCounter,
  EASE_PREMIUM,
  ParallaxImage,
  Reveal,
  StaggerGroup,
  StaggerItem,
  Tilt3DCard,
} from '@/components/motion/MotionPrimitives';
import { api } from '@/lib/api';
import { formatINR } from '@/lib/utils';
import type { Plan } from '@/lib/types';

import cafeStandImg from '@/assets/cafe-qr-stand.jpg';
import salonInteriorImg from '@/assets/salon-interior.jpg';
import dentalClinicImg from '@/assets/dental-clinic.jpg';
import customerScanImg from '@/assets/customer-scan.jpg';

const DEMO_PROFILES = [
  {
    key: 'salon',
    label: 'Royal Salon',
    category: 'Salon & Beauty',
    city: 'Pune',
    slug: 'royal-salon',
    qrCode: 'royalrec',
    placement: 'Reception Desk',
    accent: '#4F46E5',
    image: salonInteriorImg,
    hours: 'Open · 10 AM – 9 PM',
    services: [
      { name: 'Signature Haircut & Styling', price: '₹499' },
      { name: 'Keratin Smooth Treatment', price: '₹3,499' },
      { name: 'Glow Facial Ritual', price: '₹1,299' },
    ],
  },
  {
    key: 'dental',
    label: 'Smile Dental Clinic',
    category: 'Dental & Skin Clinic',
    city: 'Mumbai',
    slug: 'smile-dental-clinic',
    qrCode: 'smilerec',
    placement: 'Front Desk Stand',
    accent: '#0F766E',
    image: dentalClinicImg,
    hours: 'Open · 9:30 AM – 8 PM',
    services: [
      { name: 'Routine Checkup & Consultation', price: '₹500' },
      { name: 'Ultrasonic Scaling & Polish', price: '₹1,499' },
      { name: 'Teeth Whitening Session', price: '₹4,999' },
    ],
  },
  {
    key: 'cafe',
    label: 'Urban Cafe',
    category: 'Cafe & Bakery',
    city: 'Bengaluru',
    slug: 'urban-cafe',
    qrCode: 'urbantbl',
    placement: 'Table Tent #04',
    accent: '#9A3412',
    image: cafeStandImg,
    hours: 'Open · 8 AM – 11 PM',
    services: [
      { name: 'Artisanal Pour-Over Coffee', price: '₹240' },
      { name: 'Sourdough Avocado Toast', price: '₹390' },
      { name: 'Hazelnut Croissant', price: '₹210' },
    ],
  },
];

const CATEGORIES = [
  {
    icon: Scissors,
    title: 'Salons & Spas',
    desc: 'Share service menus, WhatsApp bookings, and capture chair-side feedback effortlessly.',
    sample: '/b/royal-salon',
  },
  {
    icon: Stethoscope,
    title: 'Dental & Skin Clinics',
    desc: 'Give patients timings, consultation lists, directions, and calm post-visit feedback links.',
    sample: '/b/smile-dental-clinic',
  },
  {
    icon: UtensilsCrossed,
    title: 'Cafes & Restaurants',
    desc: 'Place dynamic table QR tents for menus, Wi-Fi info, Instagram, and instant reviews.',
    sample: '/b/urban-cafe',
  },
  {
    icon: Dumbbell,
    title: 'Gyms & Fitness Studios',
    desc: 'Highlight class plans, trainer contact, trial passes, and member check-in feedback.',
    sample: '/b/fitness-zone-gym',
  },
  {
    icon: GraduationCap,
    title: 'Coaching Institutes',
    desc: 'Present batch schedules, course brochures, parent inquiry WhatsApp, and campus maps.',
    sample: '/b/bright-future-academy',
  },
  {
    icon: ShoppingBag,
    title: 'Local Boutiques & Retail',
    desc: 'Turn billing-counter scans into repeat Instagram followers and direct WhatsApp orders.',
    sample: '/b/royal-salon',
  },
];

const COMPARISON_ROWS = [
  { feature: 'Edit phone, timings & prices without reprinting', paper: false, basic: false, taprate: true },
  { feature: 'Mobile digital business profile (/b/your-name)', paper: false, basic: false, taprate: true },
  { feature: 'One-tap WhatsApp, call, directions & Instagram', paper: false, basic: false, taprate: true },
  { feature: 'Multiple location QR codes (reception, tables, billing)', paper: false, basic: false, taprate: true },
  { feature: 'Private customer feedback inbox', paper: false, basic: false, taprate: true },
  { feature: 'Policy-compliant independent Google Review CTA', paper: false, basic: false, taprate: true },
  { feature: 'Daily scan & click analytics dashboard', paper: false, basic: false, taprate: true },
  { feature: 'A5 printable counter stand export', paper: false, basic: true, taprate: true },
];

const STORIES = [
  {
    image: salonInteriorImg,
    name: 'Royal Salon',
    city: 'Pune · Demo Showcase',
    metric: '712+ QR scans / 30d',
    quote:
      'Guests scan the reception stand while checking out to book their next haircut on WhatsApp and share private styling notes with our manager.',
    slug: 'royal-salon',
  },
  {
    image: dentalClinicImg,
    name: 'Smile Dental Clinic',
    city: 'Mumbai · Demo Showcase',
    metric: '3 placement QRs live',
    quote:
      'Having separate QR stands at reception, consultation rooms, and the pharmacy desk showed us exactly where patients engage most.',
    slug: 'smile-dental-clinic',
  },
  {
    image: customerScanImg,
    name: 'Urban Cafe',
    city: 'Bengaluru · Demo Showcase',
    metric: '1-tap menu + feedback',
    quote:
      'Dynamic table tents eliminated constant menu reprinting — seasonal coffee specials go live across every table in under ten seconds.',
    slug: 'urban-cafe',
  },
];

const FAQS = [
  {
    q: 'Do I need technical skills to set up TAPRATE?',
    a: 'Not at all. Our guided 6-step setup walks you through entering your business info, hours, social links, services, and optional Google Review link in under 5 minutes. Your smart QR codes are generated automatically.',
  },
  {
    q: 'Do I have to reprint my QR code if my phone number or services change?',
    a: 'Never. Every TAPRATE QR code is dynamic and points to your hosted digital business profile. Update prices, timings, offers, or WhatsApp anytime and existing printed stands immediately reflect the change.',
  },
  {
    q: 'How does the Google Review integration comply with Google policy?',
    a: 'We strictly prohibit review gating. Every customer sees the optional Google Review button regardless of whether they select 1 star or 5 stars. Private feedback is collected independently so your team can improve service internally.',
  },
  {
    q: 'Can I place different QR codes at reception, billing counter, and tables?',
    a: 'Yes. Starter supports up to 3 placement QR codes and Growth provides unlimited QR codes (subject to fair use), each with independent scan counts, print-ready A5 stand templates, and analytics comparisons.',
  },
  {
    q: 'How do payments and plan upgrades work?',
    a: 'Plans are priced transparently in INR (₹) monthly or annually on our Razorpay-ready billing architecture. Start on the Free plan with zero credit card required and upgrade whenever your business grows.',
  },
  {
    q: 'Where are uploaded logos and cover images stored?',
    a: 'All customer-uploaded logos and cover photography are delivered via ImageKit cloud CDN rather than local server storage, ensuring crisp mobile loading across India.',
  },
];

const SPARK_BARS = [34, 48, 41, 62, 58, 76, 69, 88, 82, 95, 91, 100];

export function HomePage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [annual, setAnnual] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [activeDemoIdx, setActiveDemoIdx] = useState(0);
  const [simRating, setSimRating] = useState<number>(2);
  const [copiedCode, setCopiedCode] = useState(false);

  const activeDemo = DEMO_PROFILES[activeDemoIdx];
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://taprate.in';
  const qrUrl = `${origin}/q/${activeDemo.qrCode}`;

  useEffect(() => {
    api
      .get<{ data: { plans: Plan[] } }>('/public/plans', true)
      .then((r) => setPlans(r.data.plans || []))
      .catch(() => {});
  }, []);

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(qrUrl).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const simMessage = useMemo(() => {
    if (simRating <= 2) return 'We appreciate honest feedback — share privately with the owner below.';
    if (simRating === 3) return 'Thank you for rating — tell us how we can make your next visit even better.';
    return 'Glad you enjoyed your visit! Feel free to leave a note or optional public review.';
  }, [simRating]);

  return (
    <MarketingLayout>
      <SEOHead
        title="TAPRATE — Digital Business Identity, Smart QR & Growth Platform"
        description="Turn every counter scan into WhatsApp chats, verified feedback, and clear analytics. Built for local businesses across India with zero review gating."
      />

      {/* SECTION 1: Animated Hero + Interactive 3D QR Stage */}
      <section className="relative overflow-hidden border-b border-border bg-background">
        <AmbientBackdrop />
        <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-14 pb-16 md:pt-20 md:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 text-left">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: EASE_PREMIUM }}
                className="inline-flex items-center gap-2 rounded-full border border-border bg-card/90 backdrop-blur px-3 py-1 text-xs font-medium text-muted-foreground shadow-card mb-6"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Built for local businesses across India
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.06, ease: EASE_PREMIUM }}
                className="text-[2.25rem] sm:text-5xl lg:text-[3.35rem] font-semibold tracking-[-0.038em] leading-[1.06] text-foreground"
              >
                One smart QR stand. Every customer{' '}
                <span className="bg-gradient-to-r from-indigo-600 via-indigo-500 to-sky-600 dark:from-indigo-400 dark:via-indigo-300 dark:to-sky-400 bg-clip-text text-transparent">
                  connected.
                </span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.52, delay: 0.14, ease: EASE_PREMIUM }}
                className="mt-5 max-w-lg text-[15px] sm:text-base text-muted-foreground leading-relaxed"
              >
                Give walk-in guests a crisp digital business profile, direct WhatsApp & call actions, private customer feedback, and policy-compliant Google Review access — backed by real-time scan analytics.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.48, delay: 0.22, ease: EASE_PREMIUM }}
                className="mt-8 flex flex-wrap items-center gap-3"
              >
                <Link to="/register">
                  <Button size="lg" variant="primary" className="shadow-sm">
                    Start Free in 5 Minutes
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/b/royal-salon">
                  <Button size="lg" variant="outline">
                    Explore Live Profile
                    <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                  </Button>
                </Link>
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.34 }}
                className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Free forever plan
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  No card required
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                  Zero review gating
                </span>
              </motion.div>
            </div>

            {/* Right Interactive 3D Product Stage */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.16, ease: EASE_PREMIUM }}
              className="lg:col-span-6 relative"
            >
              <Tilt3DCard maxTilt={5} className="rounded-3xl">
                <div className="relative rounded-3xl border border-border bg-card p-2.5 shadow-product">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-surface">
                    <img
                      src={cafeStandImg}
                      alt="Minimalist frosted acrylic TAPRATE QR stand on a stone cafe counter"
                      loading="eager"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/35 via-transparent to-transparent" />
                  </div>

                  {/* Floating Live Scan QR Overlay Card */}
                  <div className="hidden sm:flex animate-float-slow absolute -left-6 -bottom-6 items-center gap-3.5 rounded-2xl border border-border bg-card/95 backdrop-blur-md p-3.5 shadow-elevated">
                    <div className="relative overflow-hidden rounded-xl border border-border bg-white p-2">
                      <QRCodeSVG value={`${origin}/b/royal-salon`} size={64} fgColor="#09090B" />
                      <div
                        aria-hidden="true"
                        className="animate-scan-sweep absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-indigo-500 to-transparent"
                      />
                    </div>
                    <div className="pr-1">
                      <p className="text-[11px] font-medium text-muted-foreground">Live Dynamic QR</p>
                      <p className="text-xs font-semibold text-foreground">/b/royal-salon</p>
                      <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        No reprints needed
                      </span>
                    </div>
                  </div>

                  {/* Floating Metric Chip */}
                  <div className="hidden sm:flex animate-float-delayed absolute -right-4 top-6 items-center gap-2.5 rounded-2xl border border-border bg-card/95 backdrop-blur-md px-3.5 py-2.5 shadow-elevated">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <BarChart3 className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-medium text-muted-foreground">30-day scans (demo)</p>
                      <p className="text-sm font-semibold text-foreground tabular-nums">712 scans · +24%</p>
                    </div>
                  </div>
                </div>
              </Tilt3DCard>
            </motion.div>
          </div>
        </div>
      </section>

      {/* SECTION 2: Animated Proof Strip */}
      <section className="border-b border-border bg-surface/70">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center md:text-left">
            {[
              { value: 5, suffix: ' min', label: 'Guided 6-step onboarding' },
              { value: 100, suffix: '%', label: 'Google review policy compliant' },
              { value: 3, suffix: '+ formats', label: 'SVG, PNG & A5 print stand' },
              { value: 0, suffix: ' reprints', label: 'Dynamic live profile updates' },
            ].map((item, i) => (
              <Reveal key={item.label} delay={i * 0.05} className="space-y-0.5">
                <p className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground tabular-nums">
                  <AnimatedCounter value={item.value} suffix={item.suffix} />
                </p>
                <p className="text-xs text-muted-foreground">{item.label}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3: Interactive QR Stand & Placement Demo */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-20 md:py-24">
        <Reveal className="max-w-2xl mb-12">
          <Badge variant="primary" className="mb-3">Interactive QR Demo</Badge>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-foreground">
            Switch locations. Watch your QR stand update live.
          </h2>
          <p className="mt-3 text-sm sm:text-[15px] text-muted-foreground leading-relaxed">
            Every placement gets its own dynamic QR code, printable A5 tabletop card, and independent analytics. Pick a live demo business below to inspect or scan.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-3">
            {DEMO_PROFILES.map((item, idx) => {
              const active = idx === activeDemoIdx;
              return (
                <button
                  key={item.key}
                  onClick={() => setActiveDemoIdx(idx)}
                  className={`w-full text-left rounded-2xl border p-4 transition-all duration-200 ${
                    active
                      ? 'border-primary/40 bg-card shadow-elevated'
                      : 'border-border bg-card/50 hover:bg-card hover:border-foreground/15'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white"
                        style={{ backgroundColor: item.accent }}
                      >
                        <QrCode className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-foreground">{item.label}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.category} · {item.city}
                        </p>
                      </div>
                    </div>
                    <Badge variant={active ? 'primary' : 'secondary'}>{item.placement}</Badge>
                  </div>
                </button>
              );
            })}
            <p className="pt-2 text-[11px] text-muted-foreground">
              Interactive demo workspaces are clearly labelled as sample data inside the sandbox.
            </p>
          </div>

          <div className="lg:col-span-7">
            <Tilt3DCard maxTilt={6} className="rounded-3xl">
              <div className="rounded-3xl border border-border bg-surface p-6 sm:p-10 shadow-card">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeDemo.key}
                    initial={{ opacity: 0, y: 12, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.98 }}
                    transition={{ duration: 0.32, ease: EASE_PREMIUM }}
                    className="mx-auto max-w-sm rounded-2xl border border-border bg-white text-zinc-900 p-7 text-center shadow-elevated"
                  >
                    <div
                      className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-white"
                      style={{ backgroundColor: activeDemo.accent }}
                    >
                      {activeDemo.placement}
                    </div>
                    <h3 className="text-lg font-semibold tracking-tight">{activeDemo.label}</h3>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Scan to view services, WhatsApp & feedback
                    </p>

                    <div className="my-5 inline-flex items-center justify-center rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-sm">
                      <QRCodeSVG
                        value={qrUrl}
                        size={158}
                        fgColor={activeDemo.accent}
                        level="M"
                      />
                    </div>

                    <div className="flex items-center justify-center gap-2 text-[11px] font-mono text-zinc-500 bg-zinc-50 rounded-lg py-1.5 px-3 border border-zinc-200/80">
                      <span className="truncate">/q/{activeDemo.qrCode}</span>
                      <button
                        type="button"
                        onClick={handleCopyLink}
                        className="text-zinc-600 hover:text-zinc-950 shrink-0"
                        aria-label="Copy demo QR link"
                      >
                        {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-2">
                      <Link
                        to={`/q/${activeDemo.qrCode}`}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-50 transition-colors"
                      >
                        Open QR Hub
                      </Link>
                      <Link
                        to={`/b/${activeDemo.slug}`}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90"
                        style={{ backgroundColor: activeDemo.accent }}
                      >
                        View Profile
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </Tilt3DCard>
          </div>
        </div>
      </section>

      {/* SECTION 4: Digital Business Profile Showcase */}
      <section className="border-y border-border bg-surface/60">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-20 md:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <Reveal className="lg:col-span-5 space-y-5">
              <Badge variant="secondary">Digital Business Profile</Badge>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-foreground">
                A crisp mobile storefront customers actually want to use.
              </h2>
              <p className="text-sm sm:text-[15px] text-muted-foreground leading-relaxed">
                Replace clunky PDF menus and scattered links with a single fast-loading page featuring your services, INR pricing, open/closed status, WhatsApp chat, directions, and Instagram.
              </p>

              <ul className="space-y-2.5 text-sm text-foreground">
                {[
                  'Branded with your logo, cover photo & accent color via ImageKit',
                  'Instant live Open / Closed badge synced to business hours',
                  'One-tap WhatsApp, Phone Call, Instagram & Google Maps',
                  'Built-in service & pricing catalog with instant updates',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <Check className="h-3 w-3" />
                    </span>
                    <span className="text-[13.5px] text-muted-foreground">{line}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-2 flex flex-wrap gap-2">
                {DEMO_PROFILES.map((p, i) => (
                  <button
                    key={p.key}
                    onClick={() => setActiveDemoIdx(i)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      i === activeDemoIdx
                        ? 'border-foreground bg-foreground text-background'
                        : 'border-border bg-card text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </Reveal>

            <div className="lg:col-span-7 relative flex items-center justify-center">
              <ParallaxImage
                src={activeDemo.image}
                alt={`${activeDemo.label} interior showcase`}
                className="w-full aspect-[4/3] rounded-3xl border border-border shadow-card"
                offset={20}
              />

              {/* Borderless Floating Phone Frame */}
              <motion.div
                key={activeDemo.key}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: EASE_PREMIUM }}
                className="hidden sm:block absolute right-4 sm:right-8 -bottom-6 w-[235px] sm:w-[258px] rounded-[2rem] border-[6px] border-zinc-900 bg-white text-zinc-900 shadow-product overflow-hidden"
              >
                <div className="relative h-24 w-full overflow-hidden">
                  <img
                    src={activeDemo.image}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
                  <span className="absolute top-2.5 left-3 rounded-full bg-emerald-500/95 px-2 py-0.5 text-[9px] font-semibold text-white">
                    {activeDemo.hours}
                  </span>
                </div>
                <div className="p-3.5 space-y-3">
                  <div>
                    <p className="text-sm font-semibold leading-tight">{activeDemo.label}</p>
                    <p className="text-[10px] text-zinc-500">{activeDemo.category} · {activeDemo.city}</p>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-[10px] font-medium">
                    <div
                      className="flex flex-col items-center gap-1 rounded-lg py-1.5 text-white"
                      style={{ backgroundColor: activeDemo.accent }}
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </div>
                    <div className="flex flex-col items-center gap-1 rounded-lg border border-zinc-200 py-1.5 text-zinc-700">
                      <Phone className="h-3.5 w-3.5" />
                      Call
                    </div>
                    <div className="flex flex-col items-center gap-1 rounded-lg border border-zinc-200 py-1.5 text-zinc-700">
                      <Star className="h-3.5 w-3.5" />
                      Review
                    </div>
                  </div>
                  <div className="space-y-1.5 pt-1 border-t border-zinc-100">
                    {activeDemo.services.slice(0, 2).map((s) => (
                      <div key={s.name} className="flex items-center justify-between text-[10px]">
                        <span className="truncate pr-2 text-zinc-600">{s.name}</span>
                        <span className="font-semibold shrink-0">{s.price}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: Policy-Compliant Feedback Workflow Animation */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-24 md:py-28">
        <Reveal className="text-center max-w-2xl mx-auto mb-12">
          <Badge variant="success" className="mb-3">
            <ShieldCheck className="h-3 w-3" />
            Google Policy Compliant
          </Badge>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-foreground">
            Private feedback. Zero review gating.
          </h2>
          <p className="mt-3 text-sm sm:text-[15px] text-muted-foreground">
            Try tapping any star rating below. Whether a guest picks 1★ or 5★, both private feedback and the optional Google Review link stay equally accessible.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-5">
            {[
              {
                num: '01',
                title: 'Guest scans QR at checkout',
                desc: 'Opens cleanly in the phone browser — zero app install or login needed.',
              },
              {
                num: '02',
                title: 'Private feedback reaches your inbox',
                desc: 'Low or high ratings stay private inside your dashboard so managers can act fast.',
              },
              {
                num: '03',
                title: 'Independent Google Review option',
                desc: 'Shown identically on every rating from 1★ to 5★ — fully compliant with Google guidelines.',
              },
            ].map((step, i) => (
              <Reveal key={step.num} delay={i * 0.08}>
                <div className="flex items-start gap-4 rounded-2xl border border-border bg-card p-4 shadow-card">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-semibold text-primary tabular-nums">
                    {step.num}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">{step.title}</h3>
                    <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          <div className="lg:col-span-7">
            <Reveal delay={0.1}>
              <div className="rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-elevated max-w-xl mx-auto">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Interactive Compliance Simulator
                    </p>
                    <p className="text-sm font-semibold text-foreground mt-0.5">
                      How was your visit today?
                    </p>
                  </div>
                  <Badge variant="outline" className="tabular-nums">
                    {simRating} / 5 selected
                  </Badge>
                </div>

                <div className="flex items-center justify-center rounded-2xl bg-surface border border-border py-5 mb-5">
                  <StarRating value={simRating} onChange={setSimRating} size="lg" />
                </div>

                <AnimatePresence mode="wait">
                  <motion.p
                    key={simRating}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22 }}
                    className="text-xs text-muted-foreground text-center mb-5"
                  >
                    {simMessage}
                  </motion.p>
                </AnimatePresence>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border bg-surface/60 p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                        <MessageSquareText className="h-3.5 w-3.5 text-primary" />
                        Private Feedback
                      </span>
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Always visible · sent only to the business owner.
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/35 p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                        <Star className="h-3.5 w-3.5 fill-emerald-600 text-emerald-600 dark:fill-emerald-400 dark:text-emerald-400" />
                        Google Review Link
                      </span>
                      <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                        Always visible
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-800/80 dark:text-emerald-200/80">
                      Never hidden — even when a guest picks {simRating}★.
                    </p>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* SECTION 6: Interactive Dashboard Preview */}
      <section className="border-y border-border bg-surface/60 overflow-hidden">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-20 md:py-24">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-xl">
              <Badge variant="primary" className="mb-3">Owner Workspace</Badge>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-foreground">
                Every scan, tap, and review in one calm console.
              </h2>
            </div>
            <Link to="/register">
              <Button variant="outline" size="sm">
                Create Your Workspace
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </Reveal>

          <Tilt3DCard maxTilt={3.5} className="rounded-3xl">
            <div className="rounded-3xl border border-border bg-card shadow-product overflow-hidden">
              {/* Browser topbar */}
              <div className="flex items-center justify-between border-b border-border bg-surface/80 px-4 py-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                </div>
                <div className="rounded-md border border-border bg-background px-3 py-0.5 text-[11px] font-mono text-muted-foreground">
                  taprate.in/dashboard
                </div>
                <span className="text-[10px] font-medium text-muted-foreground">Sample preview</span>
              </div>

              <div className="p-5 sm:p-8 space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
                  {[
                    { label: 'QR Scans (30d)', value: 712, icon: QrCode },
                    { label: 'Profile Views', value: 491, icon: Smartphone },
                    { label: 'WhatsApp Chats', value: 173, icon: MessageCircle },
                    { label: 'Review Clicks', value: 150, icon: Star },
                  ].map((stat) => (
                    <div key={stat.label} className="rounded-2xl border border-border bg-surface/40 p-4">
                      <div className="flex items-center justify-between text-muted-foreground mb-2">
                        <span className="text-[11px] font-medium">{stat.label}</span>
                        <stat.icon className="h-3.5 w-3.5" />
                      </div>
                      <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                        <AnimatedCounter value={stat.value} />
                      </p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
                  <div className="md:col-span-8 rounded-2xl border border-border bg-surface/35 p-5 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-5">
                      <div>
                        <p className="text-xs font-semibold text-foreground">Daily Engagement Trend</p>
                        <p className="text-[11px] text-muted-foreground">Reception Desk + Billing Counter QRs</p>
                      </div>
                      <Badge variant="success">+24% vs last period</Badge>
                    </div>
                    <div className="h-32 flex items-end gap-1.5 sm:gap-2.5">
                      {SPARK_BARS.map((h, i) => (
                        <motion.div
                          key={i}
                          initial={{ scaleY: 0 }}
                          whileInView={{ scaleY: 1 }}
                          viewport={{ once: true }}
                          transition={{ duration: 0.45, delay: i * 0.035, ease: EASE_PREMIUM }}
                          style={{ height: `${h}%`, transformOrigin: 'bottom' }}
                          className={`flex-1 rounded-t-md ${
                            i >= SPARK_BARS.length - 3
                              ? 'bg-primary'
                              : 'bg-primary/25 dark:bg-primary/35'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="md:col-span-4 rounded-2xl border border-border bg-surface/35 p-5 space-y-3.5">
                    <p className="text-xs font-semibold text-foreground">Top Placements</p>
                    {[
                      { name: 'Reception Stand', pct: 58, scans: '413' },
                      { name: 'Billing Counter', pct: 27, scans: '192' },
                      { name: 'Waiting Lounge', pct: 15, scans: '107' },
                    ].map((row) => (
                      <div key={row.name} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">{row.name}</span>
                          <span className="font-semibold tabular-nums">{row.scans}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-border overflow-hidden">
                          <motion.div
                            initial={{ scaleX: 0 }}
                            whileInView={{ scaleX: 1 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.6, ease: EASE_PREMIUM }}
                            style={{ width: `${row.pct}%`, transformOrigin: 'left' }}
                            className="h-full rounded-full bg-primary"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </Tilt3DCard>
        </div>
      </section>

      {/* SECTION 7: Business Category Showcase */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-20 md:py-24">
        <Reveal className="max-w-2xl mb-12">
          <Badge variant="secondary" className="mb-3">Designed for India</Badge>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-foreground">
            Tailored for every neighbourhood storefront.
          </h2>
          <p className="mt-3 text-sm sm:text-[15px] text-muted-foreground">
            Whether customers wait in a salon chair, cafe booth, or clinic lobby, TAPRATE fits naturally onto any counter.
          </p>
        </Reveal>

        <StaggerGroup className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CATEGORIES.map((cat) => (
            <StaggerItem key={cat.title}>
              <Link
                to={cat.sample}
                className="group block h-full hairline-card-hover p-5"
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface border border-border text-foreground group-hover:bg-primary group-hover:text-white group-hover:border-primary transition-colors duration-200">
                    <cat.icon className="h-5 w-5" />
                  </span>
                  <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform duration-200 group-hover:translate-x-1 group-hover:text-foreground" />
                </div>
                <h3 className="text-[15px] font-semibold text-foreground">{cat.title}</h3>
                <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">{cat.desc}</p>
              </Link>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </section>

      {/* SECTION 8: Feature Comparison Table */}
      <section className="border-y border-border bg-surface/50">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 py-20 md:py-24">
          <Reveal className="text-center max-w-xl mx-auto mb-12">
            <Badge variant="secondary" className="mb-3">Why TAPRATE</Badge>
            <h2 className="text-3xl font-semibold tracking-[-0.03em] text-foreground">
              More than a static black-and-white QR square.
            </h2>
          </Reveal>

          <Reveal>
            <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-card">
              <table className="w-full min-w-[600px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-surface/60">
                    <th className="py-3.5 px-5 text-xs font-semibold text-muted-foreground">Capability</th>
                    <th className="py-3.5 px-4 text-xs font-medium text-muted-foreground text-center">Printed Cards</th>
                    <th className="py-3.5 px-4 text-xs font-medium text-muted-foreground text-center">Static QR Tools</th>
                    <th className="py-3.5 px-5 text-xs font-semibold text-primary text-center bg-primary/[0.04]">
                      TAPRATE
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-[13px]">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.feature} className="hover:bg-surface/40 transition-colors">
                      <td className="py-3.5 px-5 font-medium text-foreground">{row.feature}</td>
                      <td className="py-3.5 px-4 text-center">
                        {row.paper ? (
                          <Check className="h-4 w-4 text-emerald-600 mx-auto" />
                        ) : (
                          <X className="h-4 w-4 text-muted-foreground/45 mx-auto" />
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {row.basic ? (
                          <Check className="h-4 w-4 text-emerald-600 mx-auto" />
                        ) : (
                          <X className="h-4 w-4 text-muted-foreground/45 mx-auto" />
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-center bg-primary/[0.04]">
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary/15 text-primary">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Reveal>
        </div>
      </section>

      {/* SECTION 9: Transparent INR Pricing */}
      <section id="pricing" className="mx-auto max-w-6xl px-4 sm:px-6 py-20 md:py-24">
        <Reveal className="text-center max-w-xl mx-auto mb-10">
          <Badge variant="primary" className="mb-3">Simple INR Pricing</Badge>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-foreground">
            Start free. Scale when customers scan.
          </h2>
          <p className="mt-3 text-sm text-muted-foreground">
            No hidden onboarding fees. Switch billing anytime.
          </p>

          <div className="mt-6 inline-flex items-center rounded-full border border-border bg-surface p-1">
            {[
              { key: false, label: 'Monthly' },
              { key: true, label: 'Annual · Save 16%' },
            ].map((opt) => (
              <button
                key={String(opt.key)}
                onClick={() => setAnnual(opt.key)}
                className={`relative rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                  annual === opt.key ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {annual === opt.key && (
                  <motion.span
                    layoutId="pricing-toggle-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-card border border-border shadow-card"
                  />
                )}
                <span className="relative z-10">{opt.label}</span>
              </button>
            ))}
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {plans.map((plan, idx) => {
            const isPopular = Boolean(plan.isPopular);
            const price = plan.slug === 'free' ? 0 : annual ? plan.priceAnnual : plan.priceMonthly;
            const cycleLabel = plan.slug === 'free' ? 'forever' : annual ? '/ year' : '/ month';
            return (
              <Reveal key={plan._id} delay={idx * 0.06}>
                <div
                  className={`relative h-full flex flex-col rounded-2xl border p-6 transition-all duration-300 ${
                    isPopular
                      ? 'border-primary bg-card shadow-product md:-translate-y-1'
                      : 'border-border bg-card shadow-card hover:shadow-elevated'
                  }`}
                >
                  {isPopular && (
                    <Badge variant="primary" className="w-fit mb-3">
                      <Sparkles className="h-3 w-3" />
                      Most Popular
                    </Badge>
                  )}
                  <h3 className="text-lg font-semibold text-foreground">{plan.name}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{plan.description}</p>

                  <div className="mt-5 mb-5 flex items-baseline gap-1.5">
                    <span className="text-4xl font-semibold tracking-tight tabular-nums text-foreground">
                      {price === 0 ? '₹0' : formatINR(price)}
                    </span>
                    <span className="text-xs text-muted-foreground">{cycleLabel}</span>
                  </div>

                  <ul className="space-y-2.5 text-[13px] text-muted-foreground flex-1 mb-6">
                    {(plan.features || []).map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="h-4 w-4 shrink-0 text-primary mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>

                  <Link to="/register">
                    <Button variant={isPopular ? 'primary' : 'outline'} className="w-full">
                      {plan.slug === 'free' ? 'Start Free' : `Choose ${plan.name}`}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* SECTION 10: Visual Customer Showcases (Clearly Labelled Demo Showcases) */}
      <section className="border-t border-border bg-surface/60">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-20 md:py-24">
          <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <Badge variant="secondary" className="mb-3">Live Demo Showcases</Badge>
              <h2 className="text-3xl font-semibold tracking-[-0.03em] text-foreground">
                See TAPRATE in real-world spaces.
              </h2>
            </div>
            <p className="text-xs text-muted-foreground max-w-xs">
              Illustrative demo business profiles running live on our sandbox platform.
            </p>
          </Reveal>

          <StaggerGroup className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {STORIES.map((story) => (
              <StaggerItem key={story.name}>
                <Link to={`/b/${story.slug}`} className="group flex flex-col h-full hairline-card-hover overflow-hidden">
                  <div className="aspect-[16/10] w-full overflow-hidden bg-surface">
                    <img
                      src={story.image}
                      alt={story.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span className="text-[11px] font-medium text-muted-foreground">{story.city}</span>
                        <Badge variant="primary">{story.metric}</Badge>
                      </div>
                      <p className="text-[13px] text-foreground leading-relaxed">“{story.quote}”</p>
                    </div>
                    <div className="flex items-center justify-between text-xs font-medium text-primary">
                      <span>Inspect {story.name}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </div>
                  </div>
                </Link>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </section>

      {/* SECTION 11: Interactive FAQ Accordion */}
      <section className="mx-auto max-w-3xl px-4 sm:px-6 py-20 md:py-24">
        <Reveal className="text-center mb-10">
          <Badge variant="secondary" className="mb-3">FAQ</Badge>
          <h2 className="text-3xl font-semibold tracking-[-0.03em] text-foreground">
            Common questions
          </h2>
        </Reveal>

        <div className="space-y-2.5">
          {FAQS.map((faq, idx) => {
            const open = openFaq === idx;
            return (
              <div key={faq.q} className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
                <button
                  onClick={() => setOpenFaq(open ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-foreground hover:bg-surface/60 transition-colors"
                  aria-expanded={open}
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                      open ? 'rotate-180 text-foreground' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.24, ease: EASE_PREMIUM }}
                      className="overflow-hidden"
                    >
                      <p className="px-5 pb-4 text-[13.5px] text-muted-foreground leading-relaxed">
                        {faq.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 12: High-Contrast Final CTA */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pb-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-[#0B0C10] px-6 py-16 sm:px-12 sm:py-20 text-center text-white shadow-product">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-64 w-[520px] rounded-full bg-indigo-500/25 blur-3xl"
            />
            <div className="relative z-10 max-w-2xl mx-auto">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium text-indigo-200 mb-5">
                <Layers className="h-3.5 w-3.5" />
                Live in under 5 minutes
              </div>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em]">
                Ready to upgrade your counter experience?
              </h2>
              <p className="mt-3 text-sm sm:text-[15px] text-zinc-300 leading-relaxed">
                Launch your free digital business profile, print your first smart QR stand, and start turning everyday walk-ins into measurable local growth.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link to="/register">
                  <Button size="lg" className="bg-white text-zinc-950 hover:bg-zinc-200 border-0 shadow-lg">
                    Create Free Account
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/contact">
                  <Button
                    size="lg"
                    variant="outline"
                    className="border-zinc-700 bg-transparent text-zinc-100 hover:bg-zinc-900 hover:text-white"
                  >
                    Talk to Sales
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </MarketingLayout>
  );
}
