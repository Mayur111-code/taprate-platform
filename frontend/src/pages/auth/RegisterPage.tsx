import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { BrandLogo, SEOHead } from '@/components/common/Shared';
import { Button } from '@/components/ui/button';
import { Input, Label, Select } from '@/components/ui/input';
import { BUSINESS_CATEGORIES } from '@/lib/types';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { EASE_PREMIUM } from '@/components/motion/MotionPrimitives';
import salonImg from '@/assets/salon-interior.jpg';

const schema = z.object({
  name: z.string().min(2, 'Enter your full name.'),
  businessName: z.string().min(2, 'Enter your business name.'),
  category: z.string().min(1, 'Select a business category.'),
  email: z.string().email('Enter a valid email address.'),
  phone: z.string().max(20).optional(),
  password: z
    .string()
    .min(8, 'Minimum 8 characters.')
    .regex(/[A-Za-z]/, 'Include at least one letter.')
    .regex(/[0-9]/, 'Include at least one number.'),
});

type FormValues = z.infer<typeof schema>;

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const { error, success } = useToast();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { category: BUSINESS_CATEGORIES[0] },
  });

  const onSubmit = async (values: FormValues) => {
    setSubmitting(true);
    try {
      const res = await registerUser(values);
      success('Account created', 'Let’s complete your quick 6-step setup.');
      if (res.devVerificationUrl) {
        sessionStorage.setItem('vistar_dev_verify_url', res.devVerificationUrl);
      }
      navigate('/onboarding', { replace: true });
    } catch (err: any) {
      error('Registration failed', err?.message || 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-background">
      <SEOHead title="Start Free — TAPRATE" />

      <div className="lg:col-span-6 flex flex-col justify-between px-6 sm:px-10 py-8">
        <div className="flex items-center justify-between">
          <Link to="/" aria-label="TAPRATE Home">
            <BrandLogo size="xl" />
          </Link>
          <Link to="/login" className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors">
            Sign in
          </Link>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_PREMIUM }}
          className="mx-auto w-full max-w-[420px] py-8"
        >
          <div className="mb-6">
            <h1 className="text-2xl font-semibold tracking-tight">Create your free account</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Launch your digital business identity and printable smart QR stand in 5 minutes.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="r-name">Your name</Label>
                <Input id="r-name" placeholder="Rohan Deshmukh" {...register('name')} />
                {errors.name && <p className="text-[11px] text-rose-600">{errors.name.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="r-phone">Phone (optional)</Label>
                <Input id="r-phone" placeholder="+91 98230 11223" {...register('phone')} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="r-bname">Business name</Label>
              <Input id="r-bname" placeholder="Royal Salon" {...register('businessName')} />
              {errors.businessName && <p className="text-[11px] text-rose-600">{errors.businessName.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="r-cat">Business category</Label>
              <Select id="r-cat" {...register('category')}>
                {BUSINESS_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="r-email">Work email</Label>
              <Input id="r-email" type="email" placeholder="hello@yourbusiness.in" {...register('email')} />
              {errors.email && <p className="text-[11px] text-rose-600">{errors.email.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="r-pass">Password</Label>
              <div className="relative">
                <Input
                  id="r-pass"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Min. 8 chars with letter & number"
                  className="pr-10"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="text-[11px] text-rose-600">{errors.password.message}</p>}
            </div>

            <Button type="submit" variant="primary" className="w-full h-10 mt-1" loading={submitting}>
              Create Account & Continue
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <p className="mt-4 text-[11px] text-muted-foreground text-center leading-relaxed">
            By signing up, you agree to our{' '}
            <Link to="/terms" className="underline hover:text-foreground">Terms</Link> and{' '}
            <Link to="/privacy" className="underline hover:text-foreground">Privacy Policy</Link>.
          </p>
          <p className="mt-5 text-center text-xs text-muted-foreground">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-foreground hover:underline">
              Sign in
            </Link>
          </p>
        </motion.div>

        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            No credit card required
          </span>
          <span>© {new Date().getFullYear()} TAPRATE</span>
        </div>
      </div>

      <div className="hidden lg:block lg:col-span-6 relative p-4">
        <div className="relative h-full w-full overflow-hidden rounded-3xl border border-border bg-zinc-950 shadow-elevated">
          <img
            src={salonImg}
            alt="Contemporary minimalist salon reception"
            className="h-full w-full object-cover opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/90 via-zinc-950/25 to-transparent" />
          <div className="absolute inset-x-8 bottom-8 rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md p-6 text-white space-y-3 max-w-md">
            <h2 className="text-lg font-semibold tracking-tight">Included in your Free account</h2>
            <ul className="space-y-2 text-xs text-white/90">
              {[
                'Hosted mobile business profile (/b/your-name)',
                '1 dynamic smart QR code with A5 stand template',
                'Private customer feedback inbox',
                'Policy-compliant independent Google Review CTA',
              ].map((line) => (
                <li key={line} className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
