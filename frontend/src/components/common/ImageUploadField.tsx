import React, { useEffect, useState } from 'react';
import { ImagePlus, Loader2, Trash2, Link2, Info } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { Input, Label } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import type { MediaAsset } from '@/lib/types';

export function ImageUploadField({
  label,
  category,
  value,
  onChange,
  aspect = 'square',
  helperText,
}: {
  label: string;
  category: 'logos' | 'covers' | 'services' | 'media';
  value?: MediaAsset;
  onChange: (asset: MediaAsset) => void;
  aspect?: 'square' | 'wide';
  helperText?: string;
}) {
  const { success, error, info } = useToast();
  const [uploading, setUploading] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [ikConfigured, setIkConfigured] = useState<boolean | null>(null);
  const [urlDraft, setUrlDraft] = useState(value?.url || '');

  useEffect(() => {
    setUrlDraft(value?.url || '');
  }, [value?.url]);

  useEffect(() => {
    api
      .get<{ data: { configured: boolean } }>('/uploads/status')
      .then((res) => setIkConfigured(res.data.configured))
      .catch(() => setIkConfigured(false));
  }, []);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      error('File too large', 'Please pick an image smaller than 4 MB.');
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('category', category);
      const res = await api.upload<{ data: { url: string; fileId: string } }>('/uploads/image', fd);
      onChange({ url: res.data.url, fileId: res.data.fileId });
      success('Uploaded to ImageKit', `${label} updated.`);
    } catch (err: any) {
      if (err?.code === 'IMAGEKIT_NOT_CONFIGURED') {
        info('ImageKit not configured yet', 'Use an HTTPS image URL below, or add ImageKit keys in backend/.env.');
        setShowUrlInput(true);
      } else {
        error('Upload failed', err?.message || 'Unable to upload image.');
      }
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const applyUrl = () => {
    const trimmed = urlDraft.trim();
    if (!trimmed) {
      onChange({ url: '', fileId: '' });
      setShowUrlInput(false);
      return;
    }
    try {
      const u = new URL(trimmed);
      if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error();
      onChange({ url: trimmed, fileId: 'ext_url' });
      setShowUrlInput(false);
      success('Image URL saved');
    } catch {
      error('Invalid URL', 'Please paste a valid https:// image URL.');
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label>{label}</Label>
        <button
          type="button"
          onClick={() => setShowUrlInput((s) => !s)}
          className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors"
        >
          <Link2 className="h-3 w-3" />
          {showUrlInput ? 'Hide URL input' : 'Use image URL'}
        </button>
      </div>

      <div className="flex items-center gap-3">
        <div
          className={
            aspect === 'wide'
              ? 'h-16 w-28 shrink-0 overflow-hidden rounded-lg border border-dashed border-border bg-muted/40 flex items-center justify-center'
              : 'h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-dashed border-border bg-muted/40 flex items-center justify-center'
          }
        >
          {value?.url ? (
            <img src={value.url} alt={label} className="h-full w-full object-cover" />
          ) : (
            <ImagePlus className="h-5 w-5 text-muted-foreground" />
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-input bg-card px-3 text-xs font-medium hover:bg-muted/70 transition-colors">
              {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />}
              {uploading ? 'Uploading...' : 'Upload via ImageKit'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/svg+xml"
                onChange={handleFile}
                disabled={uploading}
                className="sr-only"
              />
            </label>
            {value?.url && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onChange({ url: '', fileId: '' })}
                className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </Button>
            )}
          </div>
          {helperText && <p className="text-[11px] text-muted-foreground">{helperText}</p>}
          {ikConfigured === false && (
            <p className="inline-flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400">
              <Info className="h-3 w-3 shrink-0" />
              ImageKit keys pending — paste an HTTPS URL or configure server env. No local disk storage is used.
            </p>
          )}
        </div>
      </div>

      {showUrlInput && (
        <div className="flex gap-2 pt-1">
          <Input
            placeholder="https://ik.imagekit.io/your-id/logo.png"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            className="h-8 text-xs"
          />
          <Button type="button" size="sm" variant="outline" onClick={applyUrl}>
            Apply
          </Button>
        </div>
      )}
    </div>
  );
}
