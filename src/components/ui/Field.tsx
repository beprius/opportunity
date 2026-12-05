import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from './cn';

const control = 'block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/30 disabled:bg-slate-100 aria-[invalid=true]:border-red-600';

interface FieldWrapProps {
  label: ReactNode;
  error?: string | undefined;
  hint?: ReactNode;
  required?: boolean | undefined;
  className?: string | undefined;
  children: (ids: { id: string; describedBy?: string }) => ReactNode;
}

export function FieldWrap({ label, error, hint, required, className, children }: FieldWrapProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errId = error ? `${id}-err` : undefined;
  const describedBy = [hintId, errId].filter(Boolean).join(' ') || undefined;
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={id} className="block text-sm font-medium text-slate-800">
        {label}
        {required && <span aria-hidden className="ms-0.5 text-red-700">*</span>}
      </label>
      {children({ id, ...(describedBy ? { describedBy } : {}) })}
      {hint && <p id={hintId} className="text-xs text-slate-600">{hint}</p>}
      {error && <p id={errId} className="text-sm text-red-700">{error}</p>}
    </div>
  );
}

type Common = { label: ReactNode; error?: string | undefined; hint?: ReactNode; wrapClassName?: string };

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & Common>(function Input(
  { label, error, hint, wrapClassName, className, required, ...rest }, ref,
) {
  return (
    <FieldWrap label={label} error={error} hint={hint} required={required} className={wrapClassName}>
      {({ id, describedBy }) => (
        <input ref={ref} id={id} aria-describedby={describedBy} aria-invalid={!!error || undefined} aria-required={required || undefined}
          className={cn(control, className)} {...rest} />
      )}
    </FieldWrap>
  );
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & Common>(function Textarea(
  { label, error, hint, wrapClassName, className, required, ...rest }, ref,
) {
  return (
    <FieldWrap label={label} error={error} hint={hint} required={required} className={wrapClassName}>
      {({ id, describedBy }) => (
        <textarea ref={ref} id={id} aria-describedby={describedBy} aria-invalid={!!error || undefined} aria-required={required || undefined}
          className={cn(control, 'min-h-24', className)} {...rest} />
      )}
    </FieldWrap>
  );
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & Common>(function Select(
  { label, error, hint, wrapClassName, className, required, children, ...rest }, ref,
) {
  return (
    <FieldWrap label={label} error={error} hint={hint} required={required} className={wrapClassName}>
      {({ id, describedBy }) => (
        <select ref={ref} id={id} aria-describedby={describedBy} aria-invalid={!!error || undefined} aria-required={required || undefined}
          className={cn(control, 'pe-8', className)} {...rest}>
          {children}
        </select>
      )}
    </FieldWrap>
  );
});

export const Checkbox = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; error?: string | undefined }>(function Checkbox(
  { label, error, className, ...rest }, ref,
) {
  const id = useId();
  return (
    <div className={className}>
      <div className="flex items-start gap-2">
        <input ref={ref} id={id} type="checkbox" aria-invalid={!!error || undefined}
          className="mt-0.5 size-4 shrink-0 rounded border-slate-400 text-brand-700 focus:ring-brand-600" {...rest} />
        <label htmlFor={id} className="text-sm text-slate-800">{label}</label>
      </div>
      {error && <p className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  );
});

export interface ChoiceOption<V extends string | number> {
  value: V;
  label: ReactNode;
}

/** Accessible radio group rendered as large tappable choices (questionnaire-friendly). */
export function ChoiceGroup<V extends string | number>({
  name, legend, options, value, onChange, error, layout = 'vertical', className, legendClassName,
}: {
  name: string;
  legend: ReactNode;
  options: readonly ChoiceOption<V>[];
  value: V | undefined | null;
  onChange: (v: V) => void;
  error?: string | undefined;
  layout?: 'vertical' | 'horizontal' | 'scale';
  className?: string;
  legendClassName?: string;
}) {
  const errId = useId();
  return (
    <fieldset className={cn('min-w-0', className)} aria-describedby={error ? errId : undefined} aria-invalid={!!error || undefined}>
      <legend className={cn('mb-2 text-base font-medium text-slate-900', legendClassName)}>{legend}</legend>
      <div className={cn(
        layout === 'vertical' && 'grid gap-2',
        layout === 'horizontal' && 'grid gap-2 sm:grid-cols-5',
        layout === 'scale' && 'grid grid-cols-7 gap-1.5',
      )}>
        {options.map((o) => {
          const checked = value === o.value;
          return (
            <label key={String(o.value)} className={cn(
              'flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-600',
              layout === 'scale' && 'justify-center px-0 text-base font-semibold',
              checked ? 'border-brand-700 bg-brand-50 text-brand-900 ring-1 ring-brand-700' : 'border-slate-300 bg-white hover:bg-slate-50',
            )}>
              <input type="radio" name={name} value={String(o.value)} checked={checked} onChange={() => onChange(o.value)}
                className={cn('size-4 shrink-0 accent-brand-700', layout === 'scale' && 'sr-only')} />
              <span>{o.label}</span>
            </label>
          );
        })}
      </div>
      {error && <p id={errId} className="mt-1.5 text-sm text-red-700">{error}</p>}
    </fieldset>
  );
}
