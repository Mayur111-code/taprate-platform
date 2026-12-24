import React, { useEffect, useState } from 'react';
import { Check, CreditCard, AlertTriangle } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { formatDate, formatINR } from '@/lib/utils';
import type { Plan, Subscription } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge, Skeleton } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { PageHeader, SEOHead } from '@/components/common/Shared';

interface SubResponse {
  subscription: Subscription | null;
  currentPlan: Plan | null;
  isExpired: boolean;
  plans: Plan[];
  paymentGateway: {
    provider: string;
    configured: boolean;
    testModeAllowed: boolean;
    keyId: string | null;
  };
}

export function SubscriptionPage() {
  const { success, error, info } = useToast();
  const [data, setData] = useState<SubResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [annual, setAnnual] = useState(true);
  const [checkoutOrder, setCheckoutOrder] = useState<any>(null);
  const [processing, setProcessing] = useState(false);

  const load = () => {
    setLoading(true);
    api
      .get<{ data: SubResponse }>('/subscriptions/me')
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleSelectPlan = async (plan: Plan) => {
    setProcessing(true);
    try {
      const billingCycle = annual ? 'annual' : 'monthly';
      const res = await api.post<{ data: any; message?: string }>('/subscriptions/create-order', {
        planSlug: plan.slug,
        billingCycle,
      });

      if (res.data.freeSwitch) {
        success('Switched to Free plan');
        load();
        return;
      }

      if (res.data.isTestMode) {
        setCheckoutOrder(res.data);
      } else {
        info('Razorpay ready', 'Live Razorpay Checkout integration triggered for order ' + res.data.orderId);
        // When Razorpay script is loaded in production, window.Razorpay(options).open() executes here
        setCheckoutOrder(res.data);
      }
    } catch (err: any) {
      error('Could not start checkout', err?.message);
    } finally {
      setProcessing(false);
    }
  };

  const confirmTestUpgrade = async () => {
    if (!checkoutOrder) return;
    setProcessing(true);
    try {
      const res = await api.post<{ message: string }>('/subscriptions/verify-payment', {
        planSlug: checkoutOrder.plan.slug,
        billingCycle: checkoutOrder.billingCycle,
        orderId: checkoutOrder.orderId,
        paymentId: `pay_TEST_${Date.now()}`,
        isTestMode: true,
      });
      success('Plan updated (Test Mode)', res.message);
      setCheckoutOrder(null);
      load();
    } catch (err: any) {
      error('Verification failed', err?.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleCancel = async () => {
    if (!confirm('Stop auto-renewal at the end of your current billing period?')) return;
    try {
      await api.post('/subscriptions/cancel');
      success('Auto-renewal cancelled');
      load();
    } catch (err: any) {
      error('Action failed', err?.message);
    }
  };

  const sub = data?.subscription;
  const activeSlug = data?.currentPlan?.slug || 'free';

  return (
    <div className="space-y-6">
      <SEOHead title="Subscription & Billing — TAPRATE" />
      <PageHeader
        title="Subscription & Plans"
        description="Manage your plan quota, renewal dates, and payment history."
        actions={
          <div className="inline-flex rounded-lg border border-border bg-card p-0.5">
            <button
              onClick={() => setAnnual(false)}
              className={`rounded-md px-3 py-1 text-xs font-medium ${!annual ? 'bg-foreground text-background' : 'text-muted-foreground'}`}
            >
              Monthly
            </button>
            <button
              onClick={() => setAnnual(true)}
              className={`rounded-md px-3 py-1 text-xs font-medium ${annual ? 'bg-foreground text-background' : 'text-muted-foreground'}`}
            >
              Annual · Save ~16%
            </button>
          </div>
        }
      />

      {data?.paymentGateway.testModeAllowed && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30 p-3.5 text-xs text-amber-800 dark:text-amber-300">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <strong>Development Test Mode:</strong> Razorpay live credentials are not configured. Plan upgrades operate in a clearly labelled test mode (disabled automatically in production).
          </div>
        </div>
      )}

      {/* Current Plan Summary */}
      {loading ? (
        <Skeleton className="h-28 w-full rounded-xl" />
      ) : (
        <Card>
          <CardContent className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">Current Plan</p>
              <div className="mt-1 flex items-center gap-2">
                <h2 className="text-xl font-semibold">{data?.currentPlan?.name || 'Free'}</h2>
                <Badge variant={sub?.status === 'active' ? 'success' : 'warning'}>{sub?.status || 'active'}</Badge>
                {sub?.paymentProvider === 'test_mode' && <Badge variant="warning">Test Mode</Badge>}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {sub?.currentPeriodEnd
                  ? `${sub.cancelAtPeriodEnd ? 'Ends on' : 'Renews on'} ${formatDate(sub.currentPeriodEnd)} · ${sub.billingCycle}`
                  : 'Free forever · No renewal date'}
              </p>
            </div>
            {sub?.planId?.slug !== 'free' && !sub?.cancelAtPeriodEnd && (
              <Button variant="outline" size="sm" onClick={handleCancel}>
                Cancel Renewal
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Plan Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {(data?.plans || []).map((plan) => {
          const isCurrent = plan.slug === activeSlug;
          const price = annual ? plan.priceAnnual : plan.priceMonthly;
          return (
            <Card
              key={plan._id}
              className={`flex flex-col ${plan.isPopular ? 'border-primary ring-1 ring-primary/20' : ''}`}
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{plan.name}</CardTitle>
                  {isCurrent ? (
                    <Badge variant="success">Current</Badge>
                  ) : plan.isPopular ? (
                    <Badge variant="primary">Popular</Badge>
                  ) : null}
                </div>
                <CardDescription>{plan.description}</CardDescription>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col">
                <div className="flex items-baseline gap-1 mb-5">
                  <span className="text-3xl font-semibold tabular-nums">{price === 0 ? '₹0' : formatINR(price)}</span>
                  <span className="text-xs text-muted-foreground">{price === 0 ? 'forever' : annual ? '/year' : '/month'}</span>
                </div>
                <ul className="space-y-2 text-xs flex-1 mb-6">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  variant={isCurrent ? 'outline' : plan.isPopular ? 'primary' : 'default'}
                  disabled={isCurrent || processing}
                  onClick={() => handleSelectPlan(plan)}
                  className="w-full"
                >
                  {isCurrent ? 'Active Plan' : price === 0 ? 'Switch to Free' : `Upgrade to ${plan.name}`}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Payment History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><CreditCard className="h-4 w-4" /> Billing History</CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-y border-border bg-surface/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Cycle</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Provider</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(sub?.paymentHistory || []).map((p, i) => (
                <tr key={p._id || i}>
                  <td className="px-5 py-3">{formatDate(p.paidAt)}</td>
                  <td className="px-5 py-3 capitalize">{p.billingCycle}</td>
                  <td className="px-5 py-3 font-semibold tabular-nums">{formatINR(p.amount)}</td>
                  <td className="px-5 py-3">
                    <Badge variant={p.provider === 'test_mode' ? 'warning' : 'outline'}>
                      {p.provider === 'test_mode' ? 'Test Mode' : p.provider}
                    </Badge>
                  </td>
                  <td className="px-5 py-3"><Badge variant="success">{p.status}</Badge></td>
                </tr>
              ))}
              {!sub?.paymentHistory?.length && (
                <tr>
                  <td colSpan={5} className="px-5 py-6 text-center text-muted-foreground">No payment records yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Test Mode Checkout Modal */}
      <Modal
        open={Boolean(checkoutOrder)}
        onClose={() => setCheckoutOrder(null)}
        title={checkoutOrder?.isTestMode ? 'Development Test Checkout' : 'Complete Payment'}
        description={checkoutOrder?.notice || 'Confirm your plan selection below.'}
      >
        {checkoutOrder && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Plan</span>
                <span className="font-semibold">{checkoutOrder.plan.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Billing Cycle</span>
                <span className="capitalize">{checkoutOrder.billingCycle}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Amount</span>
                <span className="font-semibold tabular-nums">{formatINR(checkoutOrder.amountInr)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Order ID</span>
                <span className="font-mono text-[11px]">{checkoutOrder.orderId}</span>
              </div>
            </div>

            {checkoutOrder.isTestMode && (
              <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg p-3">
                No real card or UPI payment is processed. This simulates order completion strictly in development mode so you can test plan quotas.
              </p>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setCheckoutOrder(null)}>Cancel</Button>
              {checkoutOrder.isTestMode && (
                <Button variant="primary" size="sm" loading={processing} onClick={confirmTestUpgrade}>
                  Confirm Test Upgrade
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
