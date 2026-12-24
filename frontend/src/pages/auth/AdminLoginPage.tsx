import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { ShieldCheck, Lock, Eye, EyeOff, ArrowLeft, AlertCircle } from 'lucide-react';
import { BrandLogo, SEOHead } from '@/components/common/Shared';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { EASE_PREMIUM } from '@/components/motion/MotionPrimitives';

const schema = z.object({
  email: z.string().email('Enter a valid administrator email.'),
  password: z.string().min(1, 'Password is required.'),
});

type FormValues = z.infer<typeof schema>;

export function AdminLoginPage() {
  const { adminLogin, user, isAuthenticated, isLoading } = useAuth();
  const { success } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  // Redirect already authenticated users cleanly
  useEffect(() => {
    if (isLoading || !isAuthenticated || !user) return;
    if (user.role === 'super_admin') {
      navigate('/admin/dashboard', { replace: true });
    } else {
      navigate('/dashboard', { replace: true });
    }
  }, [isLoading, isAuthenticated, user, navigate]);

  const onSubmit = async (values: FormValues) => {
    setSubmitting(true);
    setAuthError(null);
    try {
      const { user: adminUser } = await adminLogin(values.email, values.password);
      success('Console authenticated', `Signed in as ${adminUser.name}`);
      const from = (location.state as any)?.from;
      const target =
        typeof from === 'string' && from.startsWith('/admin') && from !== '/admin/login'
          ? from
          : '/admin/dashboard';
      navigate(target, { replace: true });
    } catch (err: any) {
      setAuthError(
        err?.message || 'Unable to verify administrator credentials. Access denied.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen relative flex flex-col justify-between bg-[#09090B] text-zinc-100 px-4 py-8 overflow-hidden">
      <SEOHead title="Super Admin Portal — TAPRATE" />

      {/* Subtle architectural dark grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage: 'radial-gradient(ellipse 65% 60% at 50% 45%, #000 40%, transparent 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[-140px] left-1/2 -translate-x-1/2 h-[360px] w-[620px] rounded-full bg-indigo-500/15 blur-3xl"
      />

      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-zinc-100 transition-colors">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to TAPRATE
        </Link>
        <div className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/80 px-3 py-1 text-[11px] font-medium text-zinc-300">
          <Lock className="h-3 w-3 text-indigo-400" />
          Restricted Console
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center py-10">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_PREMIUM }}
          className="w-full max-w-[400px]"
        >
          <div className="flex flex-col items-center text-center mb-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-400 shadow-lg shadow-indigo-950/50">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div className="flex items-center gap-2 mb-1">
              <span className="[&_*]:text-zinc-100">
                <BrandLogo size="lg" />
              </span>
              <span className="rounded-md border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-300">
                Admin
              </span>
            </div>
            <h1 className="mt-2 text-xl font-semibold tracking-tight text-white">
              Super Admin Sign In
            </h1>
            <p className="mt-1 text-xs text-zinc-400 max-w-xs">
              Platform administration requires server-verified Super Admin privileges. Every session attempt is audit-logged.
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-950/80 backdrop-blur-sm p-6 shadow-2xl shadow-black/60">
            {authError && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="admin-email" className="block text-xs font-medium text-zinc-300">
                  Administrator Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  placeholder="admin@yourdomain.in"
                  className="flex h-10 w-full rounded-lg border border-zinc-800 bg-zinc-900/90 px-3 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/60 focus:border-indigo-500 transition-colors"
                  {...register('email')}
                />
                {errors.email && (
                  <p className="text-[11px] text-rose-400">{errors.email.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="admin-password" className="block text-xs font-medium text-zinc-300">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter administrator password"
                    className="flex h-10 w-full rounded-lg border border-zinc-800 bg-zinc-900/90 pl-3 pr-10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/60 focus:border-indigo-500 transition-colors"
                    {...register('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-200 transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-[11px] text-rose-400">{errors.password.message}</p>
                )}
              </div>

              <Button
                type="submit"
                loading={submitting}
                className="w-full h-10 bg-indigo-600 hover:bg-indigo-500 text-white border-0 shadow-lg shadow-indigo-950/50"
              >
                Access Admin Console
              </Button>
            </form>

            <div className="mt-5 pt-4 border-t border-zinc-800/80 text-center">
              <p className="text-[11px] text-zinc-500">
                Use administrator credentials provisioned via environment seeding.
              </p>
            </div>
          </div>

          <p className="mt-5 text-center text-xs text-zinc-500">
            Business owner?{' '}
            <Link to="/login" className="font-medium text-zinc-300 hover:text-white underline underline-offset-2">
              Sign in at the Business Portal
            </Link>
          </p>
        </motion.div>
      </main>

      <footer className="relative z-10 mx-auto w-full max-w-5xl text-center text-[11px] text-zinc-600">
        Role-based access control verified server-side · TAPRATE Platform Administration
      </footer>
    </div>
  );
}
