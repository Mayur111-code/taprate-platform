import React from 'react';
import { MarketingLayout } from '@/components/layout/MarketingLayout';
import { SEOHead } from '@/components/common/Shared';

export function TermsPage() {
  return (
    <MarketingLayout>
      <SEOHead title="Terms & Conditions — TAPRATE" />
      <article className="mx-auto max-w-3xl px-4 sm:px-6 py-16 space-y-6 text-sm text-muted-foreground leading-relaxed">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">Terms & Conditions</h1>
          <p className="mt-1 text-xs">Last updated: December 2026</p>
        </div>
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">1. Acceptance of Terms</h2>
          <p>By creating an account or using TAPRATE, you agree to comply with these terms and all applicable Indian laws and regulations.</p>
        </section>
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">2. Google Review Policy & Anti-Gating</h2>
          <p>Businesses must not use TAPRATE to suppress negative reviews, incentivize positive reviews, or restrict Google Review links solely to satisfied customers. Our platform keeps Google Review access independent of customer ratings.</p>
        </section>
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">3. Subscriptions & Fair Use</h2>
          <p>Plan quotas (QR code counts, analytics retention windows, branding removal) apply based on your active subscription. Unlimited QR codes on the Growth plan are subject to reasonable fair-use limits (100 active codes per workspace unless expanded by support).</p>
        </section>
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">4. Content & Acceptable Use</h2>
          <p>You retain ownership of your business content and branding. You are responsible for ensuring uploaded imagery and business claims are accurate and lawful.</p>
        </section>
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">5. Platform Auditing & Account Safety</h2>
          <p>Super Admin access for troubleshooting and compliance is strictly role-restricted and recorded in platform audit logs.</p>
        </section>
      </article>
    </MarketingLayout>
  );
}
