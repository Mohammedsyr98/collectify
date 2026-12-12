import type { ReactNode } from 'react';

import { getFieldErrorId } from './fieldIds';

export type FormErrorFormatter = (error: string) => string;

export function FormField({
  children,
  error,
  formatError,
  frameClassName,
  htmlFor,
  icon,
  label,
  labelClassName,
}: {
  children: ReactNode;
  error?: string;
  formatError?: FormErrorFormatter;
  frameClassName?: string;
  htmlFor: string;
  icon?: ReactNode;
  label: string;
  labelClassName?: string;
}) {
  const errorId = getFieldErrorId(htmlFor);
  const displayedError = error ? (formatError?.(error) ?? error) : undefined;
  const inputFrameClassName =
    'relative flex min-h-[42px] items-center rounded-[5px] border border-border bg-background transition-all focus-within:border-primary focus-within:bg-card focus-within:ring-[3px] focus-within:ring-primary/15';

  return (
    <div className="grid gap-[5px]">
      <label
        className={['text-[0.73rem] font-bold leading-[1.3] text-card-foreground', labelClassName]
          .filter(Boolean)
          .join(' ')}
        htmlFor={htmlFor}
      >
        {label}
      </label>
      <div className={[inputFrameClassName, frameClassName].filter(Boolean).join(' ')}>
        {icon ? (
          <span className="pointer-events-none absolute start-3 inline-flex text-muted-foreground">
            {icon}
          </span>
        ) : null}
        {children}
      </div>
      {displayedError ? (
        <p
          className="m-0 text-[0.72rem] font-bold leading-[1.35] text-status-overdue-foreground"
          id={errorId}
          role="alert"
        >
          {displayedError}
        </p>
      ) : null}
    </div>
  );
}
