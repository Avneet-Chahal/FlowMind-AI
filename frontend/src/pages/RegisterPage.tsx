import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, Check } from 'lucide-react';
import type { AxiosError } from 'axios';
import AuthShell from '@/components/auth/AuthShell';
import Input from '@/components/common/Input';
import Button from '@/components/common/Button';
import { useAuthStore } from '@/store/authStore';

interface ApiErrorResponse {
  message?: string;
  errors?: Record<string, string>;
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register, isLoading } = useAuthStore();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');

  const passwordChecks = [
    { label: '8+ chars', met: form.password.length >= 8 },
    { label: 'Uppercase', met: /[A-Z]/.test(form.password) },
    { label: 'Number', met: /\d/.test(form.password) },
  ];

  function validate(): boolean {
    const nextErrors: Record<string, string> = {};
    if (!form.name.trim()) {
      nextErrors.name = 'Full name is required';
    } else if (form.name.trim().length < 2) {
      nextErrors.name = 'Name must be at least 2 characters';
    }
    if (!form.email.trim()) {
      nextErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      nextErrors.email = 'Enter a valid email address';
    }
    if (!form.password) {
      nextErrors.password = 'Password is required';
    } else if (form.password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters';
    }
    if (!form.confirmPassword) {
      nextErrors.confirmPassword = 'Confirm your password';
    } else if (form.password !== form.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setServerError('');
    if (!validate()) return;

    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      navigate('/dashboard', { replace: true });
    } catch (error) {
      const axiosError = error as AxiosError<ApiErrorResponse>;
      const fieldErrors = axiosError.response?.data?.errors;
      if (fieldErrors) {
        setErrors(fieldErrors);
      }
      setServerError(
        axiosError.response?.data?.message ||
        'Account creation failed. Please review your details and try again.',
      );
    }
  }

  return (
    <AuthShell
      title="Create account"
      subtitle="Start building autonomous AI workflows with FlowMind."
      footer={
        <>
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-brand-emerald transition-colors hover:text-brand-emerald-hover"
          >
            Sign In
          </Link>
        </>
      }
    >
      {serverError && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-status-error/25 bg-status-error/[0.08] px-3.5 py-3"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0 text-status-error" />
          <p className="text-sm leading-5 text-status-error">{serverError}</p>
        </motion.div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
        <Input
          id="register-name"
          label="Full name"
          type="text"
          placeholder="Jane Doe"
          value={form.name}
          onChange={(event) => setForm({ ...form, name: event.target.value })}
          error={errors.name}
          autoComplete="name"
          autoFocus
        />

        <Input
          id="register-email"
          label="Email address"
          type="email"
          placeholder="name@company.com"
          value={form.email}
          onChange={(event) => setForm({ ...form, email: event.target.value })}
          error={errors.email}
          autoComplete="email"
        />

        <Input
          id="register-password"
          label="Password"
          type="password"
          placeholder="Create a secure password"
          value={form.password}
          onChange={(event) => setForm({ ...form, password: event.target.value })}
          error={errors.password}
          autoComplete="new-password"
        />

        {form.password.length > 0 && (
          <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-border-default/70 bg-bg-primary/40 px-3 py-2">
            {passwordChecks.map((check) => (
              <div
                key={check.label}
                className={`flex items-center gap-1.5 text-[11px] leading-4 ${
                  check.met ? 'text-brand-mint font-medium' : 'text-fm-text-muted'
                }`}
              >
                <span className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${
                  check.met ? 'border-brand-emerald bg-brand-emerald/20 text-brand-mint' : 'border-fm-text-muted/30'
                }`}>
                  {check.met && <Check size={9} strokeWidth={3} />}
                </span>
                {check.label}
              </div>
            ))}
          </div>
        )}

        <Input
          id="register-confirm-password"
          label="Confirm password"
          type="password"
          placeholder="Repeat your password"
          value={form.confirmPassword}
          onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })}
          error={errors.confirmPassword}
          autoComplete="new-password"
        />

        {form.confirmPassword && form.password !== form.confirmPassword && (
          <p className="text-xs text-status-error">Passwords do not match.</p>
        )}

        <div className="pt-2">
          <Button type="submit" fullWidth size="lg" isLoading={isLoading}>
            Create Free Account
          </Button>
        </div>
      </form>
    </AuthShell>
  );
}
