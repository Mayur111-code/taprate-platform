import React from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

export function BrandLogo({ size = 'md', showTag = false }: { size?: 'sm' | 'md' | 'lg'; showTag?: boolean }) {
  const iconSize = size === 'sm' ? 'h-6 w-6' : size === 'lg' ? 'h-8 w-8' : 'h-7 w-7';
  const textSize = size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-lg' : 'text-[15px]';

  return (
    <span className="inline-flex items-center gap-2 select-none">
      <svg className={iconSize} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="#09090B" className="dark:fill-[#4F46E5]" />
        <rect x="7" y="7" width="7" height="7" rx="1.75" stroke="#FFFFFF" strokeWidth="2" />
        <rect x="18" y="7" width="7" height="7" rx="1.75" stroke="#FFFFFF" strokeWidth="2" />
        <rect x="7" y="18" width="7" height="7" rx="1.75" stroke="#FFFFFF" strokeWidth="2" />
        <path d="M18 19.5H21.5M21.5 19.5V25M21.5 19.5H25" stroke="#818CF8" className="dark:stroke-white" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      <span className={cn('font-semibold tracking-tight text-foreground', textSize)}>Vistar</span>
      {showTag && (
        <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
          SaaS
        </span>
      )}
    </span>
  );
}

export function StarRating({
  value,
  onChange,
  size = 'md',
  readonly = false,
}: {
  value: number;
  onChange?: (val: number) => void;
  size?: 'sm' | 'md' | 'lg';
  readonly?: boolean;
}) {
  const iconCls = size === 'sm' ? 'h-3.5 w-3.5' : size === 'lg' ? 'h-7 w-7' : 'h-5 w-5';
  return (
    <div className="inline-flex items-center gap-1" role={readonly ? 'img' : 'radiogroup'} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          onClick={() => onChange?.(star)}
          aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
          className={cn(
            'transition-transform',
            !readonly && 'cursor-pointer hover:scale-110 focus:outline-none',
            readonly && 'cursor-default'
          )}
        >
          <Star
            className={cn(
              iconCls,
              star <= value
                ? 'fill-amber-400 text-amber-400'
                : 'fill-transparent text-zinc-300 dark:text-zinc-600'
            )}
          />
        </button>
      ))}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">{title}</h1>
        {description && <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-background">
          <div className="max-w-md rounded-xl border bg-card p-6 text-center shadow-card">
            <h2 className="text-base font-semibold">Something went wrong</h2>
            <p className="mt-2 text-xs text-muted-foreground">{this.state.message || 'Please refresh the page.'}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-foreground px-4 py-2 text-xs font-medium text-background"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function SEOHead({ title, description }: { title: string; description?: string }) {
  React.useEffect(() => {
    document.title = title;
    if (description) {
      let meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', 'description');
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', description);
    }
  }, [title, description]);
  return null;
}
