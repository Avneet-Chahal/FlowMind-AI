import { type InputHTMLAttributes, forwardRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, type, className = '', id, ...props }, ref) => {
    const [showPassword, setShowPassword] = useState(false);
    const isPassword = type === 'password';
    const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;
    const inputId = id || `field-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

    return (
      <div className="w-full">
        <label htmlFor={inputId} className="block text-sm font-medium text-fm-text-secondary mb-1.5">
          {label}
        </label>
        <div className="relative">
          <input
            id={inputId}
            ref={ref}
            type={inputType}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? `${inputId}-error` : undefined}
            className={`
              w-full px-4 py-3 rounded-xl
              bg-bg-input border border-border-default
              text-fm-text-primary placeholder-fm-text-muted
              text-sm font-normal
              transition-all duration-200 ease-out
              outline-none
              focus:border-brand-emerald focus:ring-1 focus:ring-brand-emerald/30
              hover:border-border-hover
              disabled:opacity-50 disabled:cursor-not-allowed
              ${isPassword ? 'pr-12' : ''}
              ${error ? 'border-status-error focus:border-status-error focus:ring-status-error/30' : ''}
              ${className}
            `}
            {...props}
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-fm-text-muted hover:text-fm-text-primary transition-colors p-1"
              aria-label={showPassword ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          )}
        </div>
        {error && (
          <p id={`${inputId}-error`} className="mt-1.5 text-xs text-status-error">{error}</p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
export default Input;
