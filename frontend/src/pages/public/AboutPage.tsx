import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Sparkles, HeartHandshake, ArrowRight } from 'lucide-react';
import { MarketingLayout } from '@/components/layout/MarketingLayout';
import { SEOHead } from '@/components/common/Shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AmbientBackdrop, ParallaxImage, Reveal, StaggerGroup, StaggerItem } from '@/components/motion/MotionPrimitives';
import salonImg from '@/assets/salon-interior.jpg';
import clinicImg from '@/assets/dental-clinic.jpg';

export function AboutPage() {
  return (
    <MarketingLayout>
      <SEOHead title="About — TAPRATE" description="Helping Indian local businesses build trust and understand customer engagement." />
      <section className="relative overflow-hidden border-b border-border">
        <AmbientBackdrop />
        <div className="mx-auto max-w-5xl px-4 sm:px-6 py-16 md:py-20">
          <Reveal className="max-w-3xl">
            <Badge variant="primary" className="mb-3">About TAPRATE</Badge>
            <h1 className="text-3xl sm:text-5xl font-semibold tracking-[-0.035em] leading-[1.08]">
              Software designed with respect for local businesses.
            </h1>
            <p className="mt-5 text-sm sm:text-[15px] text-muted-foreground leading-relaxed">
              Millions of salons, dental clinics, cafes, gyms, and coaching centres across India rely on word of mouth and walk-in trust. Yet most digital tools are either bloated enterprise suites or barebones QR generators that stop working the moment a phone number changes.
            </p>
            <p className="mt-3 text-sm sm:text-[15px] text-muted-foreground leading-relaxed">
              TAPRATE combines a fast digital business profile, dynamic smart QR codes, ethical customer feedback collection, and clear analytics — in a single workspace any business owner can run in minutes.
            </p>
          </Reveal>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-5">
            <ParallaxImage src={salonImg} alt="Minimal modern salon interior" className="aspect-[16/10] rounded-3xl border border-border shadow-card" offset={12} eager />
            <ParallaxImage src={clinicImg} alt="Modern dental clinic reception" className="aspect-[16/10] rounded-3xl border border-border shadow-card" offset={16} eager />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 sm:px-6 py-16 md:py-20">
        <StaggerGroup className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            { icon: Sparkles, title: 'Radical simplicity', desc: 'If a feature needs a manual for a busy shop owner, we redesign it until it does not.' },
            { icon: ShieldCheck, title: 'Honest & compliant', desc: 'No dark patterns, no review gating, no selling customer contacts, and strict tenant isolation.' },
            { icon: HeartHandshake, title: 'Built for India', desc: 'WhatsApp-first contact flows, affordable INR pricing, and fast mobile pages for local networks.' },
          ].map((v) => (
            <StaggerItem key={v.title}>
              <div className="h-full hairline-card-hover p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <v.icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-[15px] font-semibold">{v.title}</h2>
                <p className="mt-1.5 text-xs sm:text-[13px] text-muted-foreground leading-relaxed">{v.desc}</p>
              </div>
            </StaggerItem>
          ))}
        </StaggerGroup>

        <Reveal className="mt-14 text-center">
          <Link to="/register">
            <Button variant="primary" size="lg">
              Build Your Profile Free
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </Reveal>
      </section>
    </MarketingLayout>
  );
}
