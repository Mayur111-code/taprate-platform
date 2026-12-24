import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  Store,
  Smartphone,
  QrCode,
  MessageSquareText,
  BarChart3,
  Scissors,
  Share2,
  CreditCard,
  Settings,
  LifeBuoy,
  Bell,
  LogOut,
  Menu,
  X,
  Moon,
  Sun,
  ExternalLink,
  CheckCheck,
} from 'lucide-react';
import { BrandLogo } from '@/components/common/Shared';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { api } from '@/lib/api';
import { cn, formatRelativeTime, getInitials } from '@/lib/utils';
import { EASE_PREMIUM, PageTransition } from '@/components/motion/MotionPrimitives';

const NAV_GROUPS = [
  {
    label: 'Workspace',
    items: [
      { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/dashboard/business', label: 'My Business', icon: Store },
      { to: '/dashboard/profile', label: 'Digital Profile', icon: Smartphone },
      { to: '/dashboard/qr', label: 'QR Management', icon: QrCode },
      { to: '/dashboard/feedback', label: 'Customer Feedback', icon: MessageSquareText },
      { to: '/dashboard/analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    label: 'Catalog & Channels',
    items: [
      { to: '/dashboard/services', label: 'Services & Pricing', icon: Scissors },
      { to: '/dashboard/social', label: 'Social Links', icon: Share2 },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/dashboard/subscription', label: 'Subscription', icon: CreditCard },
      { to: '/dashboard/settings', label: 'Settings', icon: Settings },
      { to: '/dashboard/support', label: 'Help & Support', icon: LifeBuoy },
    ],
  },
];

interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

export function DashboardShell() {
  const { user, business, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = () => {
    api
      .get<{ data: { items: NotificationItem[]; unreadCount: number } }>('/notifications')
      .then((res) => {
        setNotifications(res.data.items);
        setUnreadCount(res.data.unreadCount);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadNotifications();
  }, [location.pathname]);

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/all/read');
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center justify-between px-4 border-b border-border">
        <Link to="/dashboard" onClick={() => setSidebarOpen(false)}>
          <BrandLogo size="sm" />
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden rounded-md p-1 text-muted-foreground hover:text-foreground"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {business && (
        <div className="px-3 py-3 border-b border-border">
          <div className="flex items-center gap-2.5 rounded-xl bg-surface border border-border p-2.5">
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold text-white overflow-hidden shadow-sm"
              style={{ backgroundColor: business.branding?.primaryColor || '#4F46E5' }}
            >
              {business.branding?.logo?.url ? (
                <img src={business.branding.logo.url} alt="" className="h-full w-full object-cover" />
              ) : (
                getInitials(business.name)
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-foreground">{business.name}</p>
              <p className="truncate text-[11px] text-muted-foreground font-mono">/b/{business.slug}</p>
            </div>
          </div>
          {business.isDemo && (
            <Badge variant="warning" className="mt-2 w-full justify-center">
              Demo Workspace Data
            </Badge>
          )}
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors',
                      isActive
                        ? 'text-primary'
                        : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground'
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.span
                          layoutId="owner-nav-active"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                          className="absolute inset-0 rounded-lg bg-primary/10 -z-0"
                        />
                      )}
                      <item.icon className="relative z-10 h-4 w-4 shrink-0" />
                      <span className="relative z-10 truncate">{item.label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-border p-3 space-y-1">
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-foreground text-[11px] font-medium text-background shrink-0">
            {getInitials(user?.name || 'U')}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-foreground">{user?.name}</p>
            <p className="truncate text-[11px] text-muted-foreground">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-surface">
      <aside className="hidden lg:flex lg:w-60 lg:flex-col lg:fixed lg:inset-y-0 border-r border-border bg-card z-30">
        <SidebarContent />
      </aside>

      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.28, ease: EASE_PREMIUM }}
              className="relative z-10 w-64 max-w-[85vw] bg-card border-r border-border h-full shadow-2xl"
            >
              <SidebarContent />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="flex-1 flex flex-col lg:pl-60 min-w-0">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-border bg-card/90 backdrop-blur-md px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            {business && !business.onboarding?.completed && (
              <Link
                to="/onboarding"
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900 px-3 py-1 text-[11px] font-medium text-amber-800 dark:text-amber-300"
              >
                Finish 6-step setup →
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2">
            {business?.slug && (
              <a
                href={`/b/${business.slug}`}
                target="_blank"
                rel="noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors"
              >
                View Live Page
                <ExternalLink className="h-3 w-3 text-muted-foreground" />
              </a>
            )}
            <button
              onClick={toggleTheme}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              aria-label="Toggle theme"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen((s) => !s);
                  if (!notifOpen) loadNotifications();
                }}
                className="relative flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-primary ring-2 ring-card animate-pulse" />
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setNotifOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.98 }}
                      transition={{ duration: 0.18, ease: EASE_PREMIUM }}
                      className="absolute right-0 mt-2 z-20 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-card shadow-elevated overflow-hidden"
                    >
                      <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
                        <span className="text-xs font-semibold">Notifications</span>
                        {unreadCount > 0 && (
                          <button
                            onClick={markAllRead}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                          >
                            <CheckCheck className="h-3 w-3" />
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-72 overflow-y-auto divide-y divide-border">
                        {notifications.length === 0 ? (
                          <p className="p-4 text-center text-xs text-muted-foreground">No notifications yet.</p>
                        ) : (
                          notifications.map((n) => (
                            <button
                              key={n._id}
                              onClick={() => {
                                setNotifOpen(false);
                                if (n.link) navigate(n.link);
                              }}
                              className={cn(
                                'w-full text-left px-3.5 py-2.5 hover:bg-muted/60 transition-colors',
                                !n.read && 'bg-primary/5'
                              )}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-xs font-medium text-foreground">{n.title}</p>
                                <span className="text-[10px] text-muted-foreground shrink-0">
                                  {formatRelativeTime(n.createdAt)}
                                </span>
                              </div>
                              <p className="mt-0.5 text-[11px] text-muted-foreground line-clamp-2">{n.message}</p>
                            </button>
                          ))
                        )}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto">
          <PageTransition key={location.pathname}>
            <Outlet />
          </PageTransition>
        </main>
      </div>
    </div>
  );
}
