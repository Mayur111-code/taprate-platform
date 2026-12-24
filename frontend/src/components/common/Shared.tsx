import React from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

// Official TAPRATE brand lockup (icon + wordmark). Served from /public.
// Maintains original aspect ratio with object-contain; never stretched/cropped.
const LOGO_SRC = '/taprate-logo.png';

// Height per size variant (px): xs 28 · sm 32 · md 36 · lg 44 · xl 48
const SIZE_HEIGHT: Record<string, string> = {
  xs: 'h-7',
  sm: 'h-8',
  md: 'h-9',
  lg: 'h-11',
  xl: 'h-12',
};

export function BrandLogo({
  size = 'md',
  showTag = false,
  className,
}: {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showTag?: boolean;
  className?: string;
}) {
  const heightClass = SIZE_HEIGHT[size] || SIZE_HEIGHT.md;

  return (
    <span className={cn('inline-flex items-center gap-2 select-none', className)}>
      <img
        src={LOGO_SRC}
        alt="TAPRATE"
        className={cn('w-auto object-contain', heightClass)}
        draggable={false}
      />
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
            <img src={LOGO_SRC} alt="TAPRATE" className="mx-auto mb-4 h-11 w-auto object-contain" />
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
