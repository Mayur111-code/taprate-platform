import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { BrandLogo, SEOHead } from '@/components/common/Shared';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const { error } = useToast();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      error('Passwords do not match');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/auth/reset-password', { token, password }, true);
      setDone(true);
    } catch (err: any) {
      error('Reset failed', err?.message || 'Link may be expired.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-surface px-4 py-12">
      <SEOHead title="Set New Password — TAPRATE" />
      <div className="mx-auto w-full max-w-sm">
        <div className="flex justify-center mb-6">
          <Link to="/"><BrandLogo size="lg" /></Link>
        </div>
        <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
          {done ? (
            <div className="text-center space-y-3 py-2">
              <CheckCircle2 className="h-9 w-9 text-emerald-600 mx-auto" />
              <h1 className="text-base font-semibold">Password updated</h1>
              <p className="text-xs text-muted-foreground">You can now sign in with your new password.</p>
              <Link to="/login">
                <Button variant="primary" size="sm" className="mt-2">Go to Sign In</Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <h1 className="text-lg font-semibold">Set a new password</h1>
                <p className="mt-1 text-xs text-muted-foreground">Use at least 8 characters with letters and numbers.</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="np">New password</Label>
                <Input id="np" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cp">Confirm password</Label>
                <Input id="cp" type="password" required minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
              </div>
              <Button type="submit" variant="primary" className="w-full" loading={submitting} disabled={!token}>
                Update Password
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
