import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Eye, EyeOff, ArrowRight, ShieldAlert, CheckCircle2, Star } from 'lucide-react';
import { BrandLogo, SEOHead } from '@/components/common/Shared';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { EASE_PREMIUM } from '@/components/motion/MotionPrimitives';
import cafeStandImg from '@/assets/cafe-qr-stand.jpg';

const schema = z.object({
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

type FormValues = z.infer<typeof schema>;

export function LoginPage() {
  const { login, user, business, isAuthenticated, isLoading } = useAuth();
  const { success } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<{ message: string; isAdminRedirect?: boolean } | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (isLoading || !isAuthenticated || !user) return;
    if (user.role === 'super_admin') {
      navigate('/admin/dashboard', { replace: true });
    } else if (business && !business.onboarding?.completed) {
      navigate('/onboarding', { replace: true });
    } else {
      navigate('/dashboard', { replace: true });
    }
  }, [isLoading, isAuthenticated, user, business, navigate]);

  const onSubmit = async (values: FormValues) => {
    setSubmitting(true);
    setFormError(null);
    try {
      const { user: loggedUser, business: loggedBusiness } = await login(values.email, values.password);
      success('Welcome back', `Signed in as ${loggedUser.name}`);
      const from = (location.state as any)?.from;
      if (loggedBusiness && !loggedBusiness.onboarding?.completed) {
        navigate('/onboarding', { replace: true });
      } else if (typeof from === 'string' && from.startsWith('/dashboard')) {
        navigate(from, { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err: any) {
      const isAdminPortalMsg = err?.code === 'USE_ADMIN_LOGIN';
      setFormError({
        message: err?.message || 'Check your email and password and try again.',
        isAdminRedirect: isAdminPortalMsg,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-background">
      <SEOHead title="Business Sign In — TAPRATE" />

      {/* Left: Form Panel */}
      <div className="lg:col-span-6 flex flex-col justify-between px-6 sm:px-10 py-8">
        <div className="flex items-center justify-between">
          <Link to="/" aria-label="TAPRATE Home">
            <BrandLogo size="xl" />
          </Link>
          <Link to="/register" className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors">
            Create account
          </Link>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_PREMIUM }}
          className="mx-auto w-full max-w-[380px] py-12"
        >
          <div className="mb-7">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Welcome back
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Sign in to manage your digital business profile, smart QR codes, feedback, and analytics.
            </p>
          </div>

          {formError && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-3 text-xs text-rose-700 dark:text-rose-300"
            >
              <div className="flex items-start gap-2">
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  <p>{formError.message}</p>
                  {formError.isAdminRedirect && (
                    <Link
                      to="/admin/login"
                      className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 text-rose-800 dark:text-rose-200"
                    >
                      Go to Admin Portal
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="login-email">Work Email</Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="owner@yourbusiness.in"
                className="h-10"
                {...register('email')}
              />
              {errors.email && <p className="text-[11px] text-rose-600">{errors.email.message}</p>}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="login-password">Password</Label>
                <Link to="/forgot-password" className="text-[11px] font-medium text-primary hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="h-10 pr-10"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="text-[11px] text-rose-600">{errors.password.message}</p>}
            </div>

            <Button type="submit" variant="primary" className="w-full h-10" loading={submitting}>
              Sign In to Workspace
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          {import.meta.env.DEV && (
            <div className="mt-6 pt-5 border-t border-border">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Demo Business Sandbox
                </p>
                <span className="text-[10px] text-muted-foreground">Dev preview only</span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full justify-between text-xs"
                onClick={() => {
                  setValue('email', 'royal@demo.taprate.in');
                  setValue('password', 'Demo@12345');
                }}
              >
                <span>Fill Royal Salon Demo Owner</span>
                <span className="text-muted-foreground font-mono text-[10px]">royal@demo.taprate.in</span>
              </Button>
            </div>
          )}

          <p className="mt-6 text-center text-xs text-muted-foreground">
            New to TAPRATE?{' '}
            <Link to="/register" className="font-medium text-foreground hover:underline">
              Start free in 5 minutes
            </Link>
          </p>
        </motion.div>

        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span>Google Review Policy Compliant</span>
          <span>© {new Date().getFullYear()} TAPRATE</span>
        </div>
      </div>

      {/* Right: Editorial Visual Panel */}
      <div className="hidden lg:block lg:col-span-6 relative p-4">
        <div className="relative h-full w-full overflow-hidden rounded-3xl border border-border bg-zinc-950 shadow-elevated">
          <img
            src={cafeStandImg}
            alt="Minimal acrylic QR stand on a cafe stone counter"
            className="h-full w-full object-cover opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/90 via-zinc-950/25 to-transparent" />

          <div className="absolute inset-x-8 bottom-8 space-y-5">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2, ease: EASE_PREMIUM }}
              className="rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md p-5 text-white shadow-2xl max-w-md"
            >
              <div className="flex items-center gap-1 text-amber-300 mb-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-3.5 w-3.5 fill-amber-300" />
                ))}
                <span className="ml-2 text-[11px] font-medium text-white/80">Policy-compliant growth</span>
              </div>
              <p className="text-sm font-medium leading-relaxed text-white/95">
                “One sleek QR stand on our reception desk turned walk-in guests into WhatsApp bookings, verified feedback, and measurable monthly repeat visits.”
              </p>
              <div className="mt-3 flex items-center justify-between text-xs text-white/70">
                <span>Demo Case · Royal Salon, Pune</span>
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Live in 5 min
                </span>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
