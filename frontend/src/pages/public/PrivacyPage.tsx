import React from 'react';
import { MarketingLayout } from '@/components/layout/MarketingLayout';
import { SEOHead } from '@/components/common/Shared';

export function PrivacyPage() {
  return (
    <MarketingLayout>
      <SEOHead title="Privacy Policy — TAPRATE" />
      <article className="mx-auto max-w-3xl px-4 sm:px-6 py-16 space-y-6 text-sm text-muted-foreground leading-relaxed">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">Privacy Policy</h1>
          <p className="mt-1 text-xs">Last updated: December 2026</p>
        </div>
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">1. Information We Collect</h2>
          <p>We collect account information provided by business owners (name, email, phone, business details) and voluntary feedback messages submitted by customers who scan a business QR code.</p>
        </section>
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">2. Privacy-Conscious QR Analytics</h2>
          <p>To protect end-user privacy, QR scan and link-click analytics rely on daily rotating cryptographic session hashes rather than storing raw IP addresses or invasive cross-site tracking cookies.</p>
        </section>
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">3. Private Customer Feedback</h2>
          <p>Optional names, phone numbers, and emails shared in private feedback forms are visible strictly to the authorized business owner and are never displayed publicly or sold to third parties.</p>
        </section>
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">4. Media Storage & Security</h2>
          <p>Uploaded logos, covers, and service images are stored securely via ImageKit cloud storage — never on ephemeral local application disks. Passwords are hashed using bcrypt and API access is isolated per tenant.</p>
        </section>
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">5. Contact</h2>
          <p>For privacy requests or data deletion enquiries, contact <span className="text-foreground font-medium">support@taprate.in</span>.</p>
        </section>
      </article>
    </MarketingLayout>
  );
}
