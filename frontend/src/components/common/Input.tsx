import { type InputHTMLAttributes, forwardRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, type, className = '', id, ...props }, ref) => {
    const [showPassword, setShowPassword] = useState(false);
    const isPassword = type === 'password';
    const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;
    const inputId = id || `field-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

    return (
      <div className="w-full">
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor={inputId} className="block text-xs font-semibold uppercase tracking-wider text-fm-text-secondary select-none">
            {label}
          </label>
          {hint && (
            <span className="text-xs text-fm-text-muted">{hint}</span>
          )}
        </div>
        <div className="relative">
          <input
            id={inputId}
            ref={ref}
            type={inputType}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? `${inputId}-error` : undefined}
            className={`
              w-full px-3.5 py-2.5 rounded-lg
              bg-white border border-[#E5E0D5]
              text-[#202633] placeholder-[#8390A7]
              text-sm font-normal
              transition-colors duration-150 ease-out
              outline-none
              focus:border-[#3159C9] focus:ring-2 focus:ring-[#3159C9]/15
              hover:border-[#D0C9BB]
              disabled:bg-[#FAF8F4] disabled:opacity-60 disabled:cursor-not-allowed
              ${isPassword ? 'pr-11' : ''}
              ${error ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/15' : ''}
              ${className}
            `}
            {...props}
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8390A7] hover:text-[#202633] transition-colors p-1 rounded-md"
              aria-label={showPassword ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
              aria-pressed={showPassword}
              tabIndex={-1}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          )}
        </div>
        {error && (
          <p id={`${inputId}-error`} className="mt-1.5 text-xs font-medium text-[#DC2626]">{error}</p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
export default Input;
