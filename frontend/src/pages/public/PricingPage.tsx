import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Minus } from 'lucide-react';
import { MarketingLayout } from '@/components/layout/MarketingLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { SEOHead } from '@/components/common/Shared';
import { api } from '@/lib/api';
import { formatINR } from '@/lib/utils';
import type { Plan } from '@/lib/types';

export function PricingPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [annual, setAnnual] = useState(true);

  useEffect(() => {
    api.get<{ data: { plans: Plan[] } }>('/public/plans', true).then((r) => setPlans(r.data.plans)).catch(() => {});
  }, []);

  const matrix = [
    { label: 'Digital business profile', free: '1', starter: '1', growth: '1' },
    { label: 'Smart QR codes', free: '1', starter: '3', growth: 'Unlimited (fair use)' },
    { label: 'Analytics history', free: '7 days', starter: '30 days', growth: '90 days' },
    { label: 'Brand color & button customization', free: 'Basic', starter: 'Advanced', growth: 'Premium' },
    { label: 'Private feedback inbox & notes', free: true, starter: true, growth: true },
    { label: 'Remove platform branding', free: false, starter: true, growth: true },
    { label: 'Priority support', free: false, starter: false, growth: true },
  ];

  const renderCell = (v: string | boolean) =>
    typeof v === 'boolean' ? (
      v ? <Check className="h-4 w-4 text-emerald-600 mx-auto" /> : <Minus className="h-4 w-4 text-muted-foreground/50 mx-auto" />
    ) : (
      <span className="text-xs font-medium">{v}</span>
    );

  return (
    <MarketingLayout>
      <SEOHead title="Pricing — TAPRATE" description="Simple, transparent INR pricing for Indian local businesses." />
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 md:py-20">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Pricing</p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-semibold tracking-tight">
            Transparent pricing in INR (₹)
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Start free forever. Upgrade when your business needs more QR placements, branding removal, or deeper analytics.
          </p>
          <div className="mt-6 inline-flex items-center rounded-lg border border-border bg-card p-1">
            <button
              onClick={() => setAnnual(false)}
              className={`rounded-md px-4 py-1.5 text-xs font-medium ${!annual ? 'bg-foreground text-background' : 'text-muted-foreground'}`}
            >
              Monthly
            </button>
            <button
              onClick={() => setAnnual(true)}
              className={`rounded-md px-4 py-1.5 text-xs font-medium ${annual ? 'bg-foreground text-background' : 'text-muted-foreground'}`}
            >
              Annual · Save ~16%
            </button>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5">
          {plans.map((p) => {
            const price = annual ? p.priceAnnual : p.priceMonthly;
            return (
              <div
                key={p.slug}
                className={`flex flex-col rounded-2xl border bg-card p-6 shadow-subtle ${
                  p.isPopular ? 'border-primary ring-1 ring-primary/20' : 'border-border'
                }`}
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold">{p.name}</h2>
                  {p.isPopular && <Badge variant="primary">Most Popular</Badge>}
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground min-h-[36px]">{p.description}</p>
                <div className="mt-5 flex items-baseline gap-1">
                  <span className="text-3xl font-semibold tabular-nums">{price === 0 ? '₹0' : formatINR(price)}</span>
                  <span className="text-xs text-muted-foreground">
                    {price === 0 ? 'forever' : annual ? '/year' : '/month'}
                  </span>
                </div>
                {p.priceMonthly > 0 && annual && (
                  <p className="mt-1 text-[11px] text-emerald-600">
                    Equals ~{formatINR(Math.round(p.priceAnnual / 12))}/month
                  </p>
                )}
                <ul className="mt-6 space-y-2.5 text-xs flex-1">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link to="/register" className="mt-6">
                  <Button variant={p.isPopular ? 'primary' : 'outline'} className="w-full">
                    {price === 0 ? 'Start Free' : `Get ${p.name}`}
                  </Button>
                </Link>
              </div>
            );
          })}
        </div>

        {/* Comparison Table */}
        <div className="mt-16 overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-surface/60 text-xs font-semibold">
                <th className="p-4">Feature</th>
                <th className="p-4 text-center">Free</th>
                <th className="p-4 text-center">Starter</th>
                <th className="p-4 text-center">Growth</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {matrix.map((row) => (
                <tr key={row.label} className="text-xs">
                  <td className="p-4 font-medium text-foreground">{row.label}</td>
                  <td className="p-4 text-center text-muted-foreground">{renderCell(row.free)}</td>
                  <td className="p-4 text-center">{renderCell(row.starter)}</td>
                  <td className="p-4 text-center">{renderCell(row.growth)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </MarketingLayout>
  );
}
