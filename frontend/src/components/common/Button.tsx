import { type ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  fullWidth?: boolean;
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  fullWidth = false,
  className = '',
  disabled,
  ...props
}: ButtonProps) {
  const baseStyles = `
    inline-flex items-center justify-center gap-2
    font-semibold rounded-lg
    transition-colors duration-150 ease-out
    outline-none cursor-pointer select-none
    disabled:opacity-50 disabled:cursor-not-allowed
  `;

  const variants = {
    primary: `
      bg-[#3159C9] text-white
      hover:bg-[#2647A7] active:bg-[#1E3B8F]
      shadow-sm
    `,
    accent: `
      bg-[#F08B55] text-white
      hover:bg-[#DF763E] active:bg-[#CC642F]
      shadow-sm
    `,
    secondary: `
      bg-white border border-[#E5E0D5]
      text-[#202633]
      hover:border-[#D0C9BB] hover:bg-[#FAF8F4] active:bg-[#F4F1E9]
      shadow-xs
    `,
    ghost: `
      bg-transparent
      text-[#566176]
      hover:text-[#202633] hover:bg-[#ECE7DC]/60 active:bg-[#ECE7DC]
    `,
    danger: `
      bg-[#DC2626] text-white
      hover:bg-[#B91C1C] active:bg-[#991B1B]
      shadow-sm
    `,
  };

  const sizes = {
    sm: 'px-3.5 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-sm',
  };

  return (
    <button
      className={`
        ${baseStyles}
        ${variants[variant]}
        ${sizes[size]}
        ${fullWidth ? 'w-full' : ''}
        ${className}
      `}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
}
