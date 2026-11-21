import { CircleAlert } from "lucide-react";

type FormFieldProps = {
  id: string;
  label: string;
  error?: string;
  hint?: string;
} & React.InputHTMLAttributes<HTMLInputElement>;

export const inputClass =
  "rounded-md border border-mist bg-transparent px-3 py-2 placeholder:text-mist placeholder:normal-case aria-invalid:border-alert focus-visible:border-[var(--field-focus)] focus-visible:outline-offset-0";

export function FormField({ id, label, error, hint, className, ...inputProps }: FormFieldProps) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        name={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`${inputClass} ${className ?? ""}`}
        {...inputProps}
      />
      {error ? (
        <p id={`${id}-error`} className="flex items-start gap-2 text-sm text-alert">
          <CircleAlert size={18} className="shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-mist">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-md border border-alert px-3 py-2 text-sm text-alert">
      <CircleAlert size={18} className="shrink-0" aria-hidden="true" />
      {message}
    </p>
  );
}

/** Bouton secondaire : contour incliné, sans incliner le texte. */
export const buttonClass =
  "button-secondary inline-flex min-h-11 items-center justify-center gap-2 px-5 py-2 font-display text-xl font-semibold uppercase text-cyan disabled:opacity-50";

/** La découpe est portée par le fond : l'anneau de focus reste entier. */
export const primaryButtonClass =
  "button-primary inline-flex min-h-11 items-center justify-center gap-2 px-6 py-2 font-display text-xl font-extrabold uppercase text-night disabled:opacity-50";

export const heroButtonClass = `${primaryButtonClass} min-h-14 px-8 py-3 text-2xl`;

export const selectClass = "rounded-md border border-mist bg-night px-2 py-1 text-sm aria-invalid:border-alert focus-visible:border-[var(--field-focus)] focus-visible:outline-offset-0";
