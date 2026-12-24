import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { BrandLogo, SEOHead } from '@/components/common/Shared';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { api } from '@/lib/api';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [devUrl, setDevUrl] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post<{ data?: { devResetUrl?: string } }>('/auth/forgot-password', { email }, true);
      if (res?.data?.devResetUrl) setDevUrl(res.data.devResetUrl);
      setDone(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-surface px-4 py-12">
      <SEOHead title="Forgot Password — TAPRATE" />
      <div className="mx-auto w-full max-w-sm">
        <div className="flex justify-center mb-6">
          <Link to="/"><BrandLogo size="lg" /></Link>
        </div>
        <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
          {done ? (
            <div className="text-center space-y-3 py-2">
              <CheckCircle2 className="h-9 w-9 text-emerald-600 mx-auto" />
              <h1 className="text-base font-semibold">Check your email</h1>
              <p className="text-xs text-muted-foreground leading-relaxed">
                If an account exists for <span className="font-medium text-foreground">{email}</span>, a password reset link has been sent.
              </p>
              {devUrl && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-left text-[11px] text-amber-800 break-all">
                  <strong>Dev mode (SMTP unset):</strong>{' '}
                  <a href={devUrl} className="underline">{devUrl}</a>
                </div>
              )}
              <Link to="/login" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline pt-1">
                <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <h1 className="text-lg font-semibold">Reset your password</h1>
                <p className="mt-1 text-xs text-muted-foreground">Enter your account email and we’ll send a reset link.</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fp-email">Email address</Label>
                <Input id="fp-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="owner@business.in" />
              </div>
              <Button type="submit" variant="primary" className="w-full" loading={submitting}>
                Send Reset Link
              </Button>
              <Link to="/login" className="flex items-center justify-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
              </Link>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
