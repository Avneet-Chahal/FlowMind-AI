import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight } from 'lucide-react';
import type { AxiosError } from 'axios';
import AuthLayout from '@/components/auth/AuthLayout';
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
      nextErrors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      nextErrors.email = 'Please enter a valid email address';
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
        'Authentication failed. Please verify your email and password.',
      );
    }
  }

  return (
    <AuthLayout
      activePage="login"
      badge="Workflow Platform"
      title="Welcome back"
      subtitle="Sign in to your workspace to manage pipelines and agents."
      footer={
        <div className="flex items-center justify-center gap-1.5 text-xs text-[#566176]">
          <span>Don't have an account?</span>
          <Link
            to="/register"
            className="font-semibold text-[#3159C9] hover:text-[#2647A7] transition-colors inline-flex items-center gap-1"
          >
            <span>Create workspace account</span>
            <ArrowRight size={12} />
          </Link>
        </div>
      }
    >
      {serverError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-lg border border-[#DC2626]/20 bg-[#DC2626]/5 p-3"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0 text-[#DC2626]" />
          <p className="text-xs font-medium leading-relaxed text-[#DC2626]">{serverError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input
          id="login-email"
          label="Work Email"
          type="email"
          placeholder="name@company.com"
          value={form.email}
          onChange={(event) => setForm({ ...form, email: event.target.value })}
          error={errors.email}
          autoComplete="email"
          autoFocus
        />

        <div>
          <Input
            id="login-password"
            label="Password"
            type="password"
            placeholder="Enter your account password"
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
            error={errors.password}
            autoComplete="current-password"
          />
        </div>

        <div className="flex items-center justify-between text-xs pt-1">
          <label className="flex cursor-pointer items-center gap-2 text-[#566176] select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(event) => setRememberMe(event.target.checked)}
              className="h-4 w-4 rounded border-[#D0C9BB] text-[#3159C9] focus:ring-[#3159C9]/20 cursor-pointer"
            />
            <span>Remember session on this device</span>
          </label>
        </div>

        <div className="pt-2">
          <Button type="submit" fullWidth size="lg" isLoading={isLoading} variant="primary">
            Sign In to Workspace
          </Button>
        </div>
      </form>
    </AuthLayout>
  );
}
