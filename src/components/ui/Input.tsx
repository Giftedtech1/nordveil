import { forwardRef, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface FieldWrapperProps {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
}

function FieldChrome({
  label,
  error,
  hint,
  required,
  htmlFor,
  children,
}: FieldWrapperProps & { htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={htmlFor} className="text-sm font-medium text-slate-700">
          {label}
          {required && <span className="ml-0.5 text-red-500">*</span>}
        </label>
      )}
      {children}
      {error && <span className="text-xs font-medium text-red-600">{error}</span>}
      {!error && hint && <span className="text-xs text-slate-400">{hint}</span>}
    </div>
  );
}

const fieldBase =
  "w-full rounded-xl border bg-white px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 sm:text-sm";

type InputProps = InputHTMLAttributes<HTMLInputElement> & FieldWrapperProps;

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, required, className, id, ...props }, ref) => {
    return (
      <FieldChrome label={label} error={error} hint={hint} required={required} htmlFor={id}>
        <input
          ref={ref}
          id={id}
          className={cn(fieldBase, error ? "border-red-400" : "border-slate-300", className)}
          {...props}
        />
      </FieldChrome>
    );
  },
);
Input.displayName = "Input";

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & FieldWrapperProps;

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, hint, required, className, id, children, ...props }, ref) => {
    return (
      <FieldChrome label={label} error={error} hint={hint} required={required} htmlFor={id}>
        <select
          ref={ref}
          id={id}
          className={cn(fieldBase, "appearance-none bg-no-repeat", error ? "border-red-400" : "border-slate-300", className)}
          {...props}
        >
          {children}
        </select>
      </FieldChrome>
    );
  },
);
Select.displayName = "Select";

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & FieldWrapperProps;

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, required, className, id, ...props }, ref) => {
    return (
      <FieldChrome label={label} error={error} hint={hint} required={required} htmlFor={id}>
        <textarea
          ref={ref}
          id={id}
          className={cn(fieldBase, "min-h-20 resize-y", error ? "border-red-400" : "border-slate-300", className)}
          {...props}
        />
      </FieldChrome>
    );
  },
);
Textarea.displayName = "Textarea";
