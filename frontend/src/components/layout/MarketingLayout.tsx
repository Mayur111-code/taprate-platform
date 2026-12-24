import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, Moon, Sun, ArrowRight, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/common/Shared';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { cn } from '@/lib/utils';
import { EASE_PREMIUM } from '@/components/motion/MotionPrimitives';

const NAV_LINKS = [
  { to: '/features', label: 'Features' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export function MarketingNavbar() {
  const { user, isAuthenticated } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const dashboardHref = user?.role === 'super_admin' ? '/admin/dashboard' : '/dashboard';

  return (
    <header
      className={cn(
        'sticky top-0 z-40 w-full transition-all duration-300',
        scrolled
          ? 'border-b border-border/90 bg-background/90 backdrop-blur-lg shadow-[0_1px_12px_-6px_rgba(15,23,42,0.12)]'
          : 'border-b border-transparent bg-background/70 backdrop-blur-sm'
      )}
    >
      <div className="mx-auto flex h-15 py-2.5 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link to="/" aria-label="TAPRATE Home" className="shrink-0">
            <BrandLogo className="[&_img]:h-7 sm:[&_img]:h-9" />
          </Link>
          <nav className="hidden md:flex items-center gap-0.5">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'rounded-lg px-3 py-1.5 text-[13px] font-medium transition-all duration-200',
                    isActive
                      ? 'text-foreground bg-muted/80'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/45'
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="hidden md:flex items-center gap-2">
          <button
            onClick={toggleTheme}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            aria-label="Toggle theme"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
          {isAuthenticated ? (
            <Button size="sm" onClick={() => navigate(dashboardHref)}>
              Open Console
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>
                Sign in
              </Button>
              <Button size="sm" variant="primary" className="shadow-sm" onClick={() => navigate('/register')}>
                Start Free
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </>
          )}
        </div>

        <div className="flex md:hidden items-center gap-1">
          <button
            onClick={toggleTheme}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground"
            aria-label="Toggle theme"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
          <button
            onClick={() => setMobileOpen((s) => !s)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-foreground"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: EASE_PREMIUM }}
            className="md:hidden overflow-hidden border-t border-border bg-background/95 backdrop-blur-lg"
          >
            <div className="px-4 py-4 space-y-1.5">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-lg px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-colors"
                >
                  {item.label}
                </Link>
              ))}
              <div className="pt-3 mt-2 border-t border-border flex gap-2">
                {isAuthenticated ? (
                  <Button
                    className="w-full"
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      setMobileOpen(false);
                      navigate(dashboardHref);
                    }}
                  >
                    Open Console
                  </Button>
                ) : (
                  <>
                    <Button
                      className="flex-1"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setMobileOpen(false);
                        navigate('/login');
                      }}
                    >
                      Sign in
                    </Button>
                    <Button
                      className="flex-1"
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setMobileOpen(false);
                        navigate('/register');
                      }}
                    >
                      Start Free
                    </Button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

export function MarketingFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-12">
          <div className="col-span-2 md:col-span-4 space-y-4">
            <BrandLogo />
            <p className="max-w-xs text-[13px] text-muted-foreground leading-relaxed">
              Digital business profiles, smart printable QR codes, private customer feedback, and growth analytics crafted for local businesses across India.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200/80 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/40 px-3 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Google review policy compliant · Zero gating
            </div>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-xs font-semibold text-foreground mb-3.5">Product</h4>
            <ul className="space-y-2.5 text-[13px] text-muted-foreground">
              <li><Link to="/features" className="hover:text-foreground transition-colors">Features</Link></li>
              <li><Link to="/how-it-works" className="hover:text-foreground transition-colors">How It Works</Link></li>
              <li><Link to="/pricing" className="hover:text-foreground transition-colors">Pricing</Link></li>
              <li><Link to="/b/royal-salon" className="hover:text-foreground transition-colors">Live Sample</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-xs font-semibold text-foreground mb-3.5">Solutions</h4>
            <ul className="space-y-2.5 text-[13px] text-muted-foreground">
              <li><Link to="/b/royal-salon" className="hover:text-foreground transition-colors">Salons & Spas</Link></li>
              <li><Link to="/b/smile-dental-clinic" className="hover:text-foreground transition-colors">Clinics & Dentists</Link></li>
              <li><Link to="/b/urban-cafe" className="hover:text-foreground transition-colors">Cafes & Restaurants</Link></li>
              <li><Link to="/b/fitness-zone-gym" className="hover:text-foreground transition-colors">Gyms & Studios</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-xs font-semibold text-foreground mb-3.5">Company</h4>
            <ul className="space-y-2.5 text-[13px] text-muted-foreground">
              <li><Link to="/about" className="hover:text-foreground transition-colors">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-foreground transition-colors">Contact</Link></li>
              <li><Link to="/register" className="hover:text-foreground transition-colors">Start Free</Link></li>
              <li><Link to="/login" className="hover:text-foreground transition-colors">Business Sign In</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-xs font-semibold text-foreground mb-3.5">Legal</h4>
            <ul className="space-y-2.5 text-[13px] text-muted-foreground">
              <li><Link to="/privacy" className="hover:text-foreground transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-foreground transition-colors">Terms & Conditions</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} TAPRATE Technologies · taprate.in</span>
          <div className="flex items-center gap-4">
            <span>All pricing in INR (₹)</span>
            <span className="h-1 w-1 rounded-full bg-border" />
            <span>Made for India</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingNavbar />
      <main className="flex-1">{children}</main>
      <MarketingFooter />
    </div>
  );
}
