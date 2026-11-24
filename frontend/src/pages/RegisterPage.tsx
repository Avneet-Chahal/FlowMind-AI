import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Check } from 'lucide-react';
import type { AxiosError } from 'axios';
import AuthLayout from '@/components/auth/AuthLayout';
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
    { label: '8+ characters', met: form.password.length >= 8 },
    { label: 'One uppercase letter', met: /[A-Z]/.test(form.password) },
    { label: 'One number', met: /\d/.test(form.password) },
  ];

  function validate(): boolean {
    const nextErrors: Record<string, string> = {};
    if (!form.name.trim()) {
      nextErrors.name = 'Full name is required';
    } else if (form.name.trim().length < 2) {
      nextErrors.name = 'Name must be at least 2 characters';
    }
    if (!form.email.trim()) {
      nextErrors.email = 'Work email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      nextErrors.email = 'Please enter a valid email address';
    }
    if (!form.password) {
      nextErrors.password = 'Password is required';
    } else if (form.password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters';
    }
    if (!form.confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your password';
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
        'Registration could not be completed. Please review your details.',
      );
    }
  }

  return (
    <AuthLayout
      activePage="register"
      badge="Enterprise Workspace"
      title="Create account"
      subtitle="Deploy private AI workflows and autonomous agents."
      footer={
        <div className="flex items-center justify-center gap-1.5 text-xs text-[#566176]">
          <span>Already registered?</span>
          <Link
            to="/login"
            className="font-semibold text-[#3159C9] hover:text-[#2647A7] transition-colors inline-flex items-center gap-1"
          >
            <span>Sign in to existing workspace</span>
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

      <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
        <Input
          id="register-name"
          label="Full Name"
          type="text"
          placeholder="e.g. Alex Morgan"
          value={form.name}
          onChange={(event) => setForm({ ...form, name: event.target.value })}
          error={errors.name}
          autoComplete="name"
          autoFocus
        />

        <Input
          id="register-email"
          label="Work Email"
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
          placeholder="Create an 8+ character password"
          value={form.password}
          onChange={(event) => setForm({ ...form, password: event.target.value })}
          error={errors.password}
          autoComplete="new-password"
        />

        {form.password.length > 0 && (
          <div className="rounded-lg border border-[#E5E0D5] bg-[#FAF8F4] p-3 space-y-1.5 text-xs">
            <p className="text-[11px] font-semibold text-[#566176] uppercase tracking-wider">
              Password requirements
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 pt-1">
              {passwordChecks.map((check) => (
                <div
                  key={check.label}
                  className={`flex items-center gap-1.5 text-[11px] font-medium transition-colors ${
                    check.met ? 'text-[#1E8E5A]' : 'text-[#8390A7]'
                  }`}
                >
                  <span
                    className={`h-3.5 w-3.5 rounded-full flex items-center justify-center text-[10px] ${
                      check.met
                        ? 'bg-[#1E8E5A]/15 text-[#1E8E5A]'
                        : 'border border-[#D0C9BB] text-transparent'
                    }`}
                  >
                    <Check size={10} strokeWidth={3} />
                  </span>
                  <span>{check.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <Input
          id="register-confirm-password"
          label="Confirm Password"
          type="password"
          placeholder="Re-enter your password"
          value={form.confirmPassword}
          onChange={(event) =>
            setForm({ ...form, confirmPassword: event.target.value })
          }
          error={errors.confirmPassword}
          autoComplete="new-password"
        />

        <div className="pt-2">
          <Button type="submit" fullWidth size="lg" isLoading={isLoading} variant="primary">
            Create FlowMind Account
          </Button>
        </div>
      </form>
    </AuthLayout>
  );
}
