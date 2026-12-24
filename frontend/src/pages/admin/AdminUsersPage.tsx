import React, { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { formatDate } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { PageHeader, SEOHead } from '@/components/common/Shared';

export function AdminUsersPage() {
  const { success, error } = useToast();
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');

  const load = useCallback(() => {
    const qs = new URLSearchParams();
    if (search.trim()) qs.set('search', search.trim());
    if (role) qs.set('role', role);
    api.get(`/admin/users?${qs.toString()}`).then((r) => setUsers(r.data.items)).catch(() => {});
  }, [search, role]);

  useEffect(() => {
    const t = setTimeout(load, 150);
    return () => clearTimeout(t);
  }, [load]);

  const toggleStatus = async (u: any) => {
    try {
      await api.patch(`/admin/users/${u.id}/status`, { isActive: !u.isActive });
      success('User status updated');
      load();
    } catch (err: any) {
      error('Cannot modify user', err?.message);
    }
  };

  return (
    <div className="space-y-5">
      <SEOHead title="Users — Super Admin" />
      <PageHeader title="Users" description="Manage business owners, staff accounts, and access status." />

      <Card>
        <CardContent className="p-4 flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search name or email..." className="pl-8" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select className="w-44" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">All roles</option>
            <option value="business_owner">Business Owner</option>
            <option value="business_staff">Business Staff</option>
            <option value="super_admin">Super Admin</option>
          </Select>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-surface/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Business</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{u.name} {u.isDemo && <Badge variant="warning" className="ml-1">Demo</Badge>}</p>
                    <p className="text-[11px] text-muted-foreground">{u.email}</p>
                  </td>
                  <td className="px-4 py-3"><Badge variant="outline">{u.role}</Badge></td>
                  <td className="px-4 py-3 text-muted-foreground">{u.business?.name || '—'}</td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDate(u.createdAt)}</td>
                  <td className="px-4 py-3"><Badge variant={u.isActive ? 'success' : 'destructive'}>{u.isActive ? 'Active' : 'Suspended'}</Badge></td>
                  <td className="px-4 py-3 text-right">
                    {u.role !== 'super_admin' && (
                      <Button size="sm" variant="outline" onClick={() => toggleStatus(u)}>
                        {u.isActive ? 'Suspend' : 'Restore'}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
