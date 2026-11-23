import { type ButtonHTMLAttributes } from 'react';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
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
    font-semibold rounded-xl
    transition-all duration-200 ease-out
    outline-none cursor-pointer
    disabled:opacity-50 disabled:cursor-not-allowed
  `;

  const variants = {
    primary: `
      bg-gradient-to-r from-brand-emerald via-brand-forest to-[#047857]
      text-white
      shadow-[0_4px_20px_rgba(16,185,129,0.25)]
      hover:shadow-[0_6px_28px_rgba(16,185,129,0.38)]
      hover:brightness-110
      active:brightness-95
    `,
    secondary: `
      bg-bg-elevated border border-border-default
      text-fm-text-primary
      hover:border-border-hover hover:bg-bg-hover
    `,
    ghost: `
      bg-transparent
      text-fm-text-secondary
      hover:text-fm-text-primary hover:bg-bg-elevated/50
    `,
    danger: `
      bg-status-error/15 border border-status-error/30
      text-status-error
      hover:bg-status-error/25 hover:border-status-error/50
    `,
  };

  const sizes = {
    sm: 'px-4 py-2 text-sm',
    md: 'px-6 py-2.5 text-sm',
    lg: 'px-8 py-3 text-base',
  };

  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      className={`
        ${baseStyles}
        ${variants[variant]}
        ${sizes[size]}
        ${fullWidth ? 'w-full' : ''}
        ${className}
      `}
      disabled={disabled || isLoading}
      {...(props as object)}
    >
      {isLoading && <Loader2 size={18} className="animate-spin" />}
      {children}
    </motion.button>
  );
}
