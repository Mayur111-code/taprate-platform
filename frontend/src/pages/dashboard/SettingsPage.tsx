import React, { useState } from 'react';
import { Save, ShieldCheck, MailCheck } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import type { User } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Switch } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { PageHeader, SEOHead } from '@/components/common/Shared';

export function SettingsPage() {
  const { user, setUser } = useAuth();
  const { success, error, info } = useToast();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [prefs, setPrefs] = useState({
    emailAlerts: user?.preferences?.emailAlerts ?? true,
    feedbackNotifications: user?.preferences?.feedbackNotifications ?? true,
    weeklyDigest: user?.preferences?.weeklyDigest ?? false,
  });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [verifyUrl, setVerifyUrl] = useState('');

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.patch<{ data: { user: User } }>('/auth/profile', { name, phone, preferences: prefs });
      setUser(res.data.user);
      success('Account settings saved');
    } catch (err: any) {
      error('Save failed', err?.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPw(true);
    try {
      const res = await api.post<{ data: { token: string } }>('/auth/change-password', pw);
      localStorage.setItem('vistar_auth_token', res.data.token);
      setPw({ currentPassword: '', newPassword: '' });
      success('Password changed');
    } catch (err: any) {
      error('Could not change password', err?.message);
    } finally {
      setSavingPw(false);
    }
  };

  const resendVerify = async () => {
    try {
      const res = await api.post<{ data?: { devVerificationUrl?: string } }>('/auth/resend-verification');
      if (res.data?.devVerificationUrl) {
        setVerifyUrl(res.data.devVerificationUrl);
        info('Dev verification link ready', 'SMTP is not configured; click the link shown below.');
      } else {
        success('Verification email sent');
      }
    } catch (err: any) {
      error('Failed to send', err?.message);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <SEOHead title="Account Settings — TAPRATE" />
      <PageHeader title="Settings" description="Manage your personal account, security, and notification preferences." />

      <Card>
        <CardHeader>
          <CardTitle>Profile Information</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Full Name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label>Phone Number</Label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Email Address</Label>
              <div className="flex flex-wrap items-center gap-2">
                <Input value={user?.email || ''} disabled className="max-w-sm" />
                {user?.emailVerified ? (
                  <Badge variant="success"><MailCheck className="h-3 w-3" /> Verified</Badge>
                ) : (
                  <Button type="button" variant="outline" size="sm" onClick={resendVerify}>Verify Email</Button>
                )}
              </div>
              {verifyUrl && (
                <p className="text-[11px] text-amber-700 break-all pt-1">
                  Dev verification link: <a href={verifyUrl} className="underline">{verifyUrl}</a>
                </p>
              )}
            </div>

            <div className="pt-3 border-t border-border space-y-3">
              <p className="text-xs font-semibold">Notifications</p>
              <label className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Email security & account alerts</span>
                <Switch checked={prefs.emailAlerts} onCheckedChange={(v) => setPrefs({ ...prefs, emailAlerts: v })} />
              </label>
              <label className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">In-app feedback alerts</span>
                <Switch checked={prefs.feedbackNotifications} onCheckedChange={(v) => setPrefs({ ...prefs, feedbackNotifications: v })} />
              </label>
              <label className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Weekly engagement digest</span>
                <Switch checked={prefs.weeklyDigest} onCheckedChange={(v) => setPrefs({ ...prefs, weeklyDigest: v })} />
              </label>
            </div>

            <Button type="submit" variant="primary" size="sm" loading={savingProfile}>
              <Save className="h-3.5 w-3.5" /> Save Settings
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Security & Password</CardTitle>
          <CardDescription>Changing your password immediately revokes older active sessions.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={changePassword} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Current Password</Label>
                <Input type="password" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>New Password</Label>
                <Input type="password" required minLength={8} value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
              </div>
            </div>
            <Button type="submit" variant="outline" size="sm" loading={savingPw}>Update Password</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
