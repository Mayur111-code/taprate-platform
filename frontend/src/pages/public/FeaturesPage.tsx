import React from 'react';
import { Link } from 'react-router-dom';
import {
  QrCode,
  Smartphone,
  MessageSquareText,
  Star,
  BarChart3,
  ShieldCheck,
  Palette,
  Scissors,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { MarketingLayout } from '@/components/layout/MarketingLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { SEOHead } from '@/components/common/Shared';
import {
  AmbientBackdrop,
  ParallaxImage,
  Reveal,
  StaggerGroup,
  StaggerItem,
} from '@/components/motion/MotionPrimitives';
import cafeStandImg from '@/assets/cafe-qr-stand.jpg';

const FEATURES = [
  {
    icon: QrCode,
    title: 'Dynamic Smart QR Codes',
    desc: 'Create separate named QR codes for Reception, Billing Counter, or Waiting Area. Download PNG, SVG, or print-ready A5 stand templates. Update destinations anytime without reprinting.',
  },
  {
    icon: Smartphone,
    title: 'Digital Business Profile',
    desc: 'Every business gets a fast, mobile-first URL (/b/your-business) with logo, cover image, Call, WhatsApp, Maps, Instagram, services & pricing, and live opening hours.',
  },
  {
    icon: MessageSquareText,
    title: 'Private Customer Feedback',
    desc: 'Capture 1–5 star ratings and optional notes directly from QR scans. Filter by rating or date, mark as reviewed or resolved, and collaborate using private internal notes.',
  },
  {
    icon: Star,
    title: 'Policy-Compliant Google Reviews',
    desc: 'Display a clear Google Review button to every single customer regardless of their rating. Zero review gating, zero incentivized reviews, 100% aligned with Google guidelines.',
  },
  {
    icon: BarChart3,
    title: 'Privacy-Conscious Analytics',
    desc: 'Monitor QR scans, profile views, WhatsApp clicks, calls, and Google Review clicks across daily, weekly, and monthly views using rotating hashed session fingerprints.',
  },
  {
    icon: Palette,
    title: 'Live Branding Customization',
    desc: 'Customize brand colors, button styles (rounded, pill, sharp), logos, and cover banners using ImageKit-ready cloud media storage with instant live preview.',
  },
  {
    icon: Scissors,
    title: 'Services & Pricing Menu',
    desc: 'Showcase your treatments, clinic consultations, cafe menu, gym memberships, or coaching batches with INR pricing, durations, and availability toggles.',
  },
  {
    icon: ShieldCheck,
    title: 'Multi-Tenant Security',
    desc: 'Role-based access control, JWT authentication with instant logout revocation, bcrypt hashing, rate limiting, and complete data isolation between businesses.',
  },
  {
    icon: Lock,
    title: 'Built for India & Razorpay Ready',
    desc: 'Simple INR monthly and annual plans with transparent quotas, renewal tracking, and production-ready Razorpay payment verification.',
  },
];

export function FeaturesPage() {
  return (
    <MarketingLayout>
      <SEOHead title="Features — TAPRATE" description="Explore Smart QR codes, Digital Business Profiles, Feedback Hub, and Analytics." />
      <section className="relative overflow-hidden border-b border-border">
        <AmbientBackdrop />
        <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-16 pb-16 md:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <Reveal className="lg:col-span-6">
              <Badge variant="primary" className="mb-3">Platform Capabilities</Badge>
              <h1 className="text-3xl sm:text-5xl font-semibold tracking-[-0.035em] leading-[1.08] text-foreground">
                Everything a local business needs to grow digitally.
              </h1>
              <p className="mt-4 text-sm sm:text-[15px] text-muted-foreground leading-relaxed max-w-lg">
                Purpose-built for salons, clinics, cafes, gyms, coaching institutes, and local retail shops — replacing scattered links and static QR codes with one calm platform.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to="/register">
                  <Button variant="primary">
                    Start Free
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/b/royal-salon">
                  <Button variant="outline">View Live Profile</Button>
                </Link>
              </div>
            </Reveal>
            <Reveal delay={0.1} className="lg:col-span-6">
              <ParallaxImage
                src={cafeStandImg}
                alt="Acrylic smart QR stand resting on a stone cafe counter"
                className="aspect-[16/10] rounded-3xl border border-border shadow-product"
                offset={16}
                eager
              />
            </Reveal>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 md:py-20">
        <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f) => (
            <StaggerItem key={f.title}>
              <div className="h-full hairline-card-hover p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <f.icon className="h-4.5 w-4.5" />
                </div>
                <h3 className="mt-4 text-[15px] font-semibold text-foreground">{f.title}</h3>
                <p className="mt-1.5 text-xs sm:text-[13px] text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            </StaggerItem>
          ))}
        </StaggerGroup>

        <Reveal className="mt-14">
          <div className="rounded-2xl border border-border bg-card p-8 shadow-card flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">Ready to try it with your business?</h2>
              <p className="text-xs text-muted-foreground mt-1">Start on the Free plan and publish your profile in minutes.</p>
            </div>
            <Link to="/register">
              <Button variant="primary">
                Start Free
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </Reveal>
      </section>
    </MarketingLayout>
  );
}
