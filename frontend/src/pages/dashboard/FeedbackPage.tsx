import React, { useCallback, useEffect, useState } from 'react';
import { Search, MessageSquareText, CheckCircle2, Eye, Trash2, Send, ShieldCheck } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { formatDate } from '@/lib/utils';
import type { FeedbackItem } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge, EmptyState, Skeleton } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { PageHeader, StarRating, SEOHead } from '@/components/common/Shared';
import { SimpleBarChart } from '@/components/charts/AnalyticsCharts';

interface FeedbackResponse {
  items: FeedbackItem[];
  meta: { page: number; total: number; totalPages: number; hasNext: boolean; hasPrev: boolean };
  summary: {
    totalFeedback: number;
    averageRating: number;
    ratingDistribution: Record<string, number>;
    statusCounts: { new: number; reviewed: number; resolved: number };
  };
}

export function FeedbackPage() {
  const { success, error } = useToast();
  const [data, setData] = useState<FeedbackResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ rating: '', status: '', search: '', from: '', to: '', page: 1 });
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const load = useCallback(() => {
    setLoading(true);
    const qs = new URLSearchParams();
    qs.set('page', String(filters.page));
    qs.set('limit', '15');
    if (filters.rating) qs.set('rating', filters.rating);
    if (filters.status) qs.set('status', filters.status);
    if (filters.search.trim()) qs.set('search', filters.search.trim());
    if (filters.from) qs.set('from', filters.from);
    if (filters.to) qs.set('to', filters.to);

    api
      .get<{ data: FeedbackResponse }>(`/feedback?${qs.toString()}`)
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [filters]);

  useEffect(() => {
    const t = setTimeout(load, 150);
    return () => clearTimeout(t);
  }, [load]);

  const updateStatus = async (id: string, status: 'new' | 'reviewed' | 'resolved') => {
    try {
      await api.patch(`/feedback/${id}/status`, { status });
      success(`Marked as ${status}`);
      load();
    } catch (err: any) {
      error('Action failed', err?.message);
    }
  };

  const addNote = async (id: string) => {
    const text = (noteDrafts[id] || '').trim();
    if (!text) return;
    try {
      await api.post(`/feedback/${id}/notes`, { text });
      setNoteDrafts((prev) => ({ ...prev, [id]: '' }));
      success('Internal note added');
      load();
    } catch (err: any) {
      error('Could not add note', err?.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this private feedback entry permanently?')) return;
    try {
      await api.delete(`/feedback/${id}`);
      success('Feedback deleted');
      load();
    } catch (err: any) {
      error('Delete failed', err?.message);
    }
  };

  const distChart = data
    ? [5, 4, 3, 2, 1].map((s) => ({
        label: `${s}★`,
        count: data.summary.ratingDistribution[String(s)] || 0,
      }))
    : [];

  return (
    <div className="space-y-6">
      <SEOHead title="Customer Feedback — TAPRATE" />
      <PageHeader
        title="Customer Feedback"
        description="Private inbox visible only to your authorized business team."
        actions={
          <Badge variant="success">
            <ShieldCheck className="h-3 w-3" />
            Google Policy Compliant
          </Badge>
        }
      />

      {/* Stats + Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 grid grid-cols-2 gap-3">
          <Card>
            <CardContent className="p-4">
              <p className="text-[11px] text-muted-foreground">Total Feedback</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{data?.summary.totalFeedback ?? 0}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-[11px] text-muted-foreground">Average Rating</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">
                {data?.summary.averageRating ? `${data.summary.averageRating}★` : '—'}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-[11px] text-muted-foreground">Needs Review</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-amber-600">{data?.summary.statusCounts.new ?? 0}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-[11px] text-muted-foreground">Resolved</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-emerald-600">{data?.summary.statusCounts.resolved ?? 0}</p>
            </CardContent>
          </Card>
        </div>

        <Card className="lg:col-span-7">
          <CardHeader className="pb-2">
            <CardTitle>Rating Distribution</CardTitle>
            <CardDescription>All private ratings collected across QR & profile links</CardDescription>
          </CardHeader>
          <CardContent>
            <SimpleBarChart
              data={distChart}
              dataKey="count"
              nameKey="label"
              height={130}
              colors={['#10B981', '#22C55E', '#F59E0B', '#F97316', '#E11D48']}
            />
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search message, customer name, or contact..."
              className="pl-8"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
            />
          </div>
          <Select value={filters.rating} onChange={(e) => setFilters({ ...filters, rating: e.target.value, page: 1 })}>
            <option value="">All ratings</option>
            {[5, 4, 3, 2, 1].map((r) => (
              <option key={r} value={r}>{r} Star{r > 1 ? 's' : ''}</option>
            ))}
          </Select>
          <Select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}>
            <option value="">All statuses</option>
            <option value="new">New</option>
            <option value="reviewed">Reviewed</option>
            <option value="resolved">Resolved</option>
          </Select>
          <Input
            type="date"
            value={filters.from}
            onChange={(e) => setFilters({ ...filters, from: e.target.value, page: 1 })}
            aria-label="From date"
          />
        </CardContent>
      </Card>

      {/* Feedback List */}
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      ) : !data?.items.length ? (
        <EmptyState
          icon={MessageSquareText}
          title="No matching feedback"
          description="Try clearing filters or share your QR code to start collecting customer feedback."
        />
      ) : (
        <div className="space-y-3">
          {data.items.map((fb) => (
            <Card key={fb._id}>
              <CardContent className="p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StarRating value={fb.rating} readonly size="sm" />
                      <Badge
                        variant={
                          fb.status === 'resolved' ? 'success' : fb.status === 'reviewed' ? 'primary' : 'warning'
                        }
                      >
                        {fb.status}
                      </Badge>
                      {fb.qrCodeId?.name && <Badge variant="outline">QR: {fb.qrCodeId.name}</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">{fb.customerName || 'Anonymous customer'}</span>
                      {fb.customerContact ? ` · ${fb.customerContact}` : ''} · {formatDate(fb.createdAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {fb.status !== 'reviewed' && (
                      <Button variant="outline" size="sm" onClick={() => updateStatus(fb._id, 'reviewed')}>
                        <Eye className="h-3 w-3" /> Reviewed
                      </Button>
                    )}
                    {fb.status !== 'resolved' && (
                      <Button variant="outline" size="sm" onClick={() => updateStatus(fb._id, 'resolved')}>
                        <CheckCircle2 className="h-3 w-3 text-emerald-600" /> Resolve
                      </Button>
                    )}
                    <Button variant="ghost" size="icon-sm" onClick={() => handleDelete(fb._id)} title="Delete">
                      <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                    </Button>
                  </div>
                </div>

                <p className="text-sm text-foreground leading-relaxed">
                  {fb.message || <span className="italic text-muted-foreground">No written message provided.</span>}
                </p>

                {/* Internal Notes */}
                {fb.internalNotes?.length > 0 && (
                  <div className="rounded-lg bg-muted/50 border border-border p-3 space-y-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Internal Notes (Private)</p>
                    {fb.internalNotes.map((note, idx) => (
                      <div key={note._id || idx} className="text-xs">
                        <span className="font-medium text-foreground">{note.authorName}:</span>{' '}
                        <span className="text-muted-foreground">{note.text}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-2 pt-1">
                  <Input
                    placeholder="Add a private internal note (e.g., Called customer & resolved)..."
                    className="h-8 text-xs"
                    value={noteDrafts[fb._id] || ''}
                    onChange={(e) => setNoteDrafts((prev) => ({ ...prev, [fb._id]: e.target.value }))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addNote(fb._id);
                      }
                    }}
                  />
                  <Button type="button" size="sm" variant="secondary" onClick={() => addNote(fb._id)}>
                    <Send className="h-3 w-3" /> Add Note
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}

          {data.meta.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-xs">
              <span className="text-muted-foreground">
                Page {data.meta.page} of {data.meta.totalPages} ({data.meta.total} total)
              </span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={!data.meta.hasPrev} onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>
                  Previous
                </Button>
                <Button variant="outline" size="sm" disabled={!data.meta.hasNext} onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
