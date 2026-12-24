import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { BrandLogo, SEOHead } from '@/components/common/Shared';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMsg('Verification token is missing.');
      return;
    }
    api
      .post('/auth/verify-email', { token }, true)
      .then(() => {
        setStatus('success');
        setMsg('Your email address has been verified.');
      })
      .catch((err) => {
        setStatus('error');
        setMsg(err?.message || 'Verification link is invalid or expired.');
      });
  }, [token]);

  return (
    <div className="min-h-screen flex flex-col justify-center bg-surface px-4 py-12">
      <SEOHead title="Verify Email — TAPRATE" />
      <div className="mx-auto w-full max-w-sm">
        <div className="flex justify-center mb-6">
          <Link to="/"><BrandLogo size="lg" /></Link>
        </div>
        <div className="rounded-2xl border border-border bg-card p-6 shadow-card text-center space-y-3">
          {status === 'loading' && <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />}
          {status === 'success' && <CheckCircle2 className="h-10 w-10 mx-auto text-emerald-600" />}
          {status === 'error' && <XCircle className="h-10 w-10 mx-auto text-rose-600" />}
          <h1 className="text-base font-semibold">
            {status === 'loading' ? 'Verifying your email...' : status === 'success' ? 'Email Verified' : 'Verification Failed'}
          </h1>
          <p className="text-xs text-muted-foreground">{msg}</p>
          {status !== 'loading' && (
            <Link to="/dashboard">
              <Button variant="primary" size="sm" className="mt-2">Continue to Dashboard</Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
