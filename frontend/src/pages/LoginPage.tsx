import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle } from 'lucide-react';
import type { AxiosError } from 'axios';
import AuthShell from '@/components/auth/AuthShell';
import Input from '@/components/common/Input';
import Button from '@/components/common/Button';
import { useAuthStore } from '@/store/authStore';

interface ApiErrorResponse {
  message?: string;
  errors?: Record<string, string>;
}

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, isLoading } = useAuthStore();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  function validate(): boolean {
    const nextErrors: Record<string, string> = {};
    if (!form.email.trim()) {
      nextErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      nextErrors.email = 'Enter a valid email address';
    }
    if (!form.password) {
      nextErrors.password = 'Password is required';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setServerError('');
    if (!validate()) return;

    try {
      await login(
        { email: form.email.trim(), password: form.password },
        rememberMe,
      );
      navigate('/dashboard', { replace: true });
    } catch (error) {
      const axiosError = error as AxiosError<ApiErrorResponse>;
      const fieldErrors = axiosError.response?.data?.errors;
      if (fieldErrors) {
        setErrors(fieldErrors);
      }
      setServerError(
        axiosError.response?.data?.message ||
        'Sign in failed. Please check your credentials and try again.',
      );
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to continue orchestrating intelligent workflows."
      footer={
        <>
          New to FlowMind AI?{' '}
          <Link
            to="/register"
            className="font-semibold text-brand-emerald transition-colors hover:text-brand-emerald-hover"
          >
            Create an Account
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

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input
          id="login-email"
          label="Email address"
          type="email"
          placeholder="name@company.com"
          value={form.email}
          onChange={(event) => setForm({ ...form, email: event.target.value })}
          error={errors.email}
          autoComplete="email"
          autoFocus
        />

        <Input
          id="login-password"
          label="Password"
          type="password"
          placeholder="Enter your password"
          value={form.password}
          onChange={(event) => setForm({ ...form, password: event.target.value })}
          error={errors.password}
          autoComplete="current-password"
        />

        <div className="flex items-center justify-between gap-4 pt-1">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-fm-text-secondary select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(event) => setRememberMe(event.target.checked)}
              className="h-4 w-4 rounded border-border-default bg-bg-input accent-[#10B981] cursor-pointer"
            />
            Remember session
          </label>
        </div>

        <div className="pt-2">
          <Button type="submit" fullWidth size="lg" isLoading={isLoading}>
            Sign In to Workspace
          </Button>
        </div>
      </form>
    </AuthShell>
  );
}
