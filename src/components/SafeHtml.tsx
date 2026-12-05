import { useMemo } from 'react';
import { sanitizeHtml } from '@/lib/sanitizeHtml';
import { cn } from './ui/cn';

/** Renders translation texts that contain HTML after sanitising them. */
export function SafeHtml({ html, className, as: Tag = 'div' }: { html: string; className?: string; as?: 'div' | 'span' }) {
  const clean = useMemo(() => sanitizeHtml(html), [html]);
  return <Tag className={cn('prose-legacy', className)} dangerouslySetInnerHTML={{ __html: clean }} />;
}
