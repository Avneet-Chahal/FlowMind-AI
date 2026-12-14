import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff, LoaderCircle, Lock, Mail } from 'lucide-react';
import type { AxiosError } from 'axios';
import '@/styles/auth.css';
import AuthPageLayout from '@/components/auth/AuthPageLayout';
import { useAuthStore } from '@/store/authStore';

interface ApiErrorResponse {
  message?: string;
  errors?: Record<string, string>;
}

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, isLoading } = useAuthStore();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  function validate() {
    const next: Record<string, string> = {};
    if (!form.email.trim()) next.email = 'Work email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      next.email = 'Enter a valid email address';
    }
    if (!form.password) next.password = 'Password is required';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setServerError('');
    if (!validate()) return;

    try {
      await login({ email: form.email.trim(), password: form.password }, rememberMe);
      navigate('/dashboard', { replace: true });
    } catch (error) {
      const apiError = error as AxiosError<ApiErrorResponse>;
      if (apiError.response?.data?.errors) setErrors(apiError.response.data.errors);
      setServerError(
        apiError.response?.data?.message || 'Sign in failed. Check your credentials and try again.',
      );
    }
  }

  return (
    <AuthPageLayout
      variant="login"
      eyebrow="Intelligent workflow orchestration"
      headline={<>Automate workflows.<br />Empower your <span>team.</span></>}
      description="Bring your work, data, and AI agents together. Build thoughtful automations that give your team more room to focus."
      formTitle="Welcome Back"
      formSubtitle="Sign in to pick up where you left off."
      footer={<>New to FlowMind AI? <Link to="/register">Create an account <ArrowRight size={14} /></Link></>}
    >
      {serverError && (
        <div role="alert" className="auth-alert">
          <AlertCircle size={18} />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="auth-form">
        <div className="auth-field">
          <label htmlFor="login-email">Work email</label>
          <div className={`auth-input-wrap ${errors.email ? 'has-error' : ''}`}>
            <Mail size={18} aria-hidden="true" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'login-email-error' : undefined}
            />
          </div>
          {errors.email && <p id="login-email-error" className="auth-field-error">{errors.email}</p>}
        </div>

        <div className="auth-field">
          <label htmlFor="login-password">Password</label>
          <div className={`auth-input-wrap ${errors.password ? 'has-error' : ''}`}>
            <Lock size={18} aria-hidden="true" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'login-password-error' : undefined}
            />
            <button
              type="button"
              className="auth-password-toggle"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {errors.password && <p id="login-password-error" className="auth-field-error">{errors.password}</p>}
        </div>

        <label className="auth-remember">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(event) => setRememberMe(event.target.checked)}
          />
          <span className="auth-checkmark" aria-hidden="true" />
          <span>Remember me</span>
        </label>

        <button type="submit" disabled={isLoading} aria-busy={isLoading} className="auth-submit">
          {isLoading
            ? <><LoaderCircle size={18} className="auth-spinner" /> Signing in…</>
            : <>Sign in <ArrowRight size={18} /></>}
        </button>
      </form>
    </AuthPageLayout>
  );
}
