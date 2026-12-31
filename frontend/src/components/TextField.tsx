import type { InputHTMLAttributes } from 'react';

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  id: string;
  label: string;
  error?: string | undefined;
}

/**
 * Labelled text input with accessible error wiring: `aria-invalid` and
 * `aria-describedby` only point to the error message while it is shown.
 */
export function TextField({ id, label, error, className, ...inputProps }: TextFieldProps) {
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-slate-800">
        {label}
      </label>
      <input
        {...inputProps}
        id={id}
        aria-invalid={error !== undefined ? 'true' : 'false'}
        aria-describedby={error !== undefined ? errorId : undefined}
        className={`rounded-md border px-3 py-2 text-sm text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
          error !== undefined ? 'border-red-600' : 'border-slate-300'
        } ${className ?? ''}`}
      />
      {error !== undefined && (
        <p id={errorId} className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
