import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { MarketingLayout } from '@/components/layout/MarketingLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { SEOHead } from '@/components/common/Shared';
import { AmbientBackdrop, ParallaxImage, Reveal } from '@/components/motion/MotionPrimitives';
import customerScanImg from '@/assets/customer-scan.jpg';

const STEPS = [
  {
    n: '01',
    title: 'Register & Complete Guided Onboarding',
    desc: 'Enter your business name, category, location, social links, branding colors, and optional Google Review link in a calm 6-step wizard.',
    points: ['No coding or design tools needed', 'Automatic clean URL (/b/your-name)', 'Live preview before publishing'],
  },
  {
    n: '02',
    title: 'Generate & Print Smart QR Stands',
    desc: 'Create QR codes for each customer touchpoint — Reception Desk, Billing Counter, or Waiting Area — and export print-ready stands.',
    points: ['PNG & crisp vector SVG exports', 'A5 portrait printable acrylic stand layout', 'Dynamic routing — never reprint'],
  },
  {
    n: '03',
    title: 'Customers Scan, Connect & Share Feedback',
    desc: 'Visitors scan with any phone camera, tap Call/WhatsApp/Directions, leave private feedback, or open Google Reviews independently.',
    points: ['Ultra-fast mobile-first loading', '1–5 rating with optional contact fields', '100% Google policy compliant'],
  },
  {
    n: '04',
    title: 'Measure Engagement & Resolve Issues',
    desc: 'Track real-time QR scans, clicks, and customer sentiment in your dashboard. Follow up on concerns before they become recurring problems.',
    points: ['Daily, weekly, and monthly analytics', 'QR-wise performance comparison', 'Internal team notes & resolution status'],
  },
];

export function HowItWorksPage() {
  return (
    <MarketingLayout>
      <SEOHead title="How It Works — TAPRATE" description="Go from signup to printable smart QR stand in 4 simple steps." />
      <section className="relative overflow-hidden border-b border-border">
        <AmbientBackdrop />
        <div className="mx-auto max-w-5xl px-4 sm:px-6 pt-16 pb-14 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <Reveal className="md:col-span-7">
            <Badge variant="primary" className="mb-3">How It Works</Badge>
            <h1 className="text-3xl sm:text-5xl font-semibold tracking-[-0.035em] leading-[1.08]">
              Designed for busy owners, not engineers.
            </h1>
            <p className="mt-4 text-sm sm:text-[15px] text-muted-foreground leading-relaxed max-w-xl">
              Go from registration to live digital profile and print-ready QR code stands in under five minutes.
            </p>
          </Reveal>
          <Reveal delay={0.1} className="md:col-span-5">
            <ParallaxImage
              src={customerScanImg}
              alt="Customer scanning a minimalist wooden tabletop QR stand with smartphone"
              className="aspect-[4/3] rounded-3xl border border-border shadow-elevated"
              offset={14}
              eager
            />
          </Reveal>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 sm:px-6 py-16 md:py-20">
        <div className="space-y-5">
          {STEPS.map((s, idx) => (
            <Reveal key={s.n} delay={idx * 0.06}>
              <div className="hairline-card-hover p-6 sm:p-7 flex flex-col sm:flex-row gap-5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-sm font-semibold text-primary tabular-nums">
                  {s.n}
                </div>
                <div className="flex-1">
                  <h2 className="text-lg font-semibold tracking-tight text-foreground">{s.title}</h2>
                  <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {s.points.map((pt) => (
                      <div key={pt} className="flex items-center gap-1.5 text-xs text-foreground">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        <span>{pt}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-12 text-center">
          <Link to="/register">
            <Button size="lg" variant="primary">
              Create Your Free Account
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </Reveal>
      </section>
    </MarketingLayout>
  );
}
