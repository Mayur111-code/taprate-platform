import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { ErrorBoundary } from '@/components/common/Shared';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { AdminShell } from '@/components/layout/AdminShell';

// Public Pages
import { HomePage } from '@/pages/public/HomePage';
import { FeaturesPage } from '@/pages/public/FeaturesPage';
import { HowItWorksPage } from '@/pages/public/HowItWorksPage';
import { PricingPage } from '@/pages/public/PricingPage';
import { AboutPage } from '@/pages/public/AboutPage';
import { ContactPage } from '@/pages/public/ContactPage';
import { PrivacyPage } from '@/pages/public/PrivacyPage';
import { TermsPage } from '@/pages/public/TermsPage';
import { PublicProfilePage } from '@/pages/public/PublicProfilePage';
import { QrLandingPage } from '@/pages/public/QrLandingPage';

// Auth Pages
import { LoginPage } from '@/pages/auth/LoginPage';
import { AdminLoginPage } from '@/pages/auth/AdminLoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';
import { VerifyEmailPage } from '@/pages/auth/VerifyEmailPage';

// Onboarding
import { OnboardingPage } from '@/pages/onboarding/OnboardingPage';

// Business Owner Dashboard
import { OverviewPage } from '@/pages/dashboard/OverviewPage';
import { MyBusinessPage } from '@/pages/dashboard/MyBusinessPage';
import { DigitalProfileEditorPage } from '@/pages/dashboard/DigitalProfileEditorPage';
import { QrManagementPage } from '@/pages/dashboard/QrManagementPage';
import { FeedbackPage } from '@/pages/dashboard/FeedbackPage';
import { AnalyticsPage } from '@/pages/dashboard/AnalyticsPage';
import { ServicesPage } from '@/pages/dashboard/ServicesPage';
import { SocialLinksPage } from '@/pages/dashboard/SocialLinksPage';
import { SubscriptionPage } from '@/pages/dashboard/SubscriptionPage';
import { SettingsPage } from '@/pages/dashboard/SettingsPage';
import { HelpSupportPage } from '@/pages/dashboard/HelpSupportPage';

// Super Admin Dashboard
import { AdminOverviewPage } from '@/pages/admin/AdminOverviewPage';
import { AdminBusinessesPage } from '@/pages/admin/AdminBusinessesPage';
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage';
import { AdminSubscriptionsPage } from '@/pages/admin/AdminSubscriptionsPage';
import { AdminPlansPage } from '@/pages/admin/AdminPlansPage';
import { AdminRevenuePage } from '@/pages/admin/AdminRevenuePage';
import { AdminAnalyticsPage } from '@/pages/admin/AdminAnalyticsPage';
import { AdminSupportPage } from '@/pages/admin/AdminSupportPage';
import { AdminSettingsPage } from '@/pages/admin/AdminSettingsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
});

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <MotionConfig reducedMotion="user">
          <ThemeProvider>
            <ToastProvider>
              <AuthProvider>
                <BrowserRouter>
                  <Routes>
                    {/* Public Marketing Website */}
                    <Route path="/" element={<HomePage />} />
                    <Route path="/features" element={<FeaturesPage />} />
                    <Route path="/how-it-works" element={<HowItWorksPage />} />
                    <Route path="/pricing" element={<PricingPage />} />
                    <Route path="/about" element={<AboutPage />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/privacy" element={<PrivacyPage />} />
                    <Route path="/terms" element={<TermsPage />} />

                    {/* Public Customer Hubs */}
                    <Route path="/b/:slug" element={<PublicProfilePage />} />
                    <Route path="/q/:code" element={<QrLandingPage />} />

                    {/* Business Auth */}
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                    <Route path="/reset-password" element={<ResetPasswordPage />} />
                    <Route path="/verify-email" element={<VerifyEmailPage />} />

                    {/* Dedicated Super Admin Auth */}
                    <Route path="/admin/login" element={<AdminLoginPage />} />

                    {/* Onboarding */}
                    <Route
                      path="/onboarding"
                      element={
                        <ProtectedRoute allowedRoles={['business_owner']} redirectTo="/login">
                          <OnboardingPage />
                        </ProtectedRoute>
                      }
                    />

                    {/* Business Owner Dashboard */}
                    <Route
                      path="/dashboard"
                      element={
                        <ProtectedRoute allowedRoles={['business_owner', 'business_staff']} redirectTo="/login">
                          <DashboardShell />
                        </ProtectedRoute>
                      }
                    >
                      <Route index element={<OverviewPage />} />
                      <Route path="business" element={<MyBusinessPage />} />
                      <Route path="profile" element={<DigitalProfileEditorPage />} />
                      <Route path="qr" element={<QrManagementPage />} />
                      <Route path="feedback" element={<FeedbackPage />} />
                      <Route path="analytics" element={<AnalyticsPage />} />
                      <Route path="services" element={<ServicesPage />} />
                      <Route path="social" element={<SocialLinksPage />} />
                      <Route path="subscription" element={<SubscriptionPage />} />
                      <Route path="settings" element={<SettingsPage />} />
                      <Route path="support" element={<HelpSupportPage />} />
                    </Route>

                    {/* Super Admin Dashboard (strictly isolated & role-verified) */}
                    <Route
                      path="/admin"
                      element={
                        <ProtectedRoute allowedRoles={['super_admin']} redirectTo="/admin/login">
                          <AdminShell />
                        </ProtectedRoute>
                      }
                    >
                      <Route index element={<Navigate to="/admin/dashboard" replace />} />
                      <Route path="dashboard" element={<AdminOverviewPage />} />
                      <Route path="businesses" element={<AdminBusinessesPage />} />
                      <Route path="users" element={<AdminUsersPage />} />
                      <Route path="subscriptions" element={<AdminSubscriptionsPage />} />
                      <Route path="plans" element={<AdminPlansPage />} />
                      <Route path="revenue" element={<AdminRevenuePage />} />
                      <Route path="analytics" element={<AdminAnalyticsPage />} />
                      <Route path="support" element={<AdminSupportPage />} />
                      <Route path="settings" element={<AdminSettingsPage />} />
                    </Route>

                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </BrowserRouter>
              </AuthProvider>
            </ToastProvider>
          </ThemeProvider>
        </MotionConfig>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
