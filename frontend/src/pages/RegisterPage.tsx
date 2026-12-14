import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Check, Eye, EyeOff, LoaderCircle, Lock, Mail, User } from 'lucide-react';
import type { AxiosError } from 'axios';
import '@/styles/auth.css';
import AuthPageLayout from '@/components/auth/AuthPageLayout';
import { useAuthStore } from '@/store/authStore';

interface ApiErrorResponse {
  message?: string;
  errors?: Record<string, string>;
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register, isLoading } = useAuthStore();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const passwordChecks = [
    {
      label: '8-128 characters',
      met: form.password.length >= 8 && form.password.length <= 128,
    },
  ];

  function validate() {
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = 'Full name is required';
    else if (form.name.trim().length < 2) next.name = 'Name must be at least 2 characters';
    if (!form.email.trim()) next.email = 'Work email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      next.email = 'Enter a valid email address';
    }
    if (!form.password) next.password = 'Password is required';
    else if (form.password.length < 8 || form.password.length > 128) {
      next.password = 'Password must be between 8 and 128 characters';
    }
    if (!form.confirmPassword) next.confirmPassword = 'Please confirm your password';
    else if (form.password !== form.confirmPassword) {
      next.confirmPassword = 'Passwords do not match';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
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
      const apiError = error as AxiosError<ApiErrorResponse>;
      if (apiError.response?.data?.errors) setErrors(apiError.response.data.errors);
      setServerError(
        apiError.response?.data?.message || 'Registration failed. Check your details and try again.',
      );
    }
  }

  const fieldClass = (error?: string) => `auth-input-wrap ${error ? 'has-error' : ''}`;

  return (
    <AuthPageLayout
      variant="register"
      eyebrow="Make more room for meaningful work"
      headline={<>Start building<br />smarter <span>workflows.</span></>}
      description="Create a workspace where AI agents, knowledge, and automation work together to turn ideas into everyday momentum."
      formTitle="Create Your Account"
      formSubtitle="Get started with FlowMind AI today."
      footer={<>Already have an account? <Link to="/login">Sign in <ArrowRight size={14} /></Link></>}
    >
      {serverError && (
        <div role="alert" className="auth-alert">
          <AlertCircle size={18} />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="auth-form auth-form-compact">
        <div className="auth-field">
          <label htmlFor="register-name">Full name</label>
          <div className={fieldClass(errors.name)}>
            <User size={18} aria-hidden="true" />
            <input
              id="register-name"
              autoComplete="name"
              placeholder="Your full name"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'register-name-error' : undefined}
            />
          </div>
          {errors.name && <p id="register-name-error" className="auth-field-error">{errors.name}</p>}
        </div>

        <div className="auth-field">
          <label htmlFor="register-email">Work email</label>
          <div className={fieldClass(errors.email)}>
            <Mail size={18} aria-hidden="true" />
            <input
              id="register-email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'register-email-error' : undefined}
            />
          </div>
          {errors.email && <p id="register-email-error" className="auth-field-error">{errors.email}</p>}
        </div>

        <div className="auth-field">
          <label htmlFor="register-password">Password</label>
          <div className={fieldClass(errors.password)}>
            <Lock size={18} aria-hidden="true" />
            <input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'register-password-error' : undefined}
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
          {errors.password && <p id="register-password-error" className="auth-field-error">{errors.password}</p>}
          <div className="auth-password-requirements" aria-label="Password requirements">
            {passwordChecks.map((check) => (
              <span
                key={check.label}
                className={`auth-password-requirement ${check.met ? 'is-met' : ''}`}
              >
                <span className="auth-password-requirement-icon" aria-hidden="true">
                  {check.met && <Check size={10} strokeWidth={3} />}
                </span>
                {check.label}
              </span>
            ))}
          </div>
        </div>

        <div className="auth-field">
          <label htmlFor="register-confirm">Confirm password</label>
          <div className={fieldClass(errors.confirmPassword)}>
            <Lock size={18} aria-hidden="true" />
            <input
              id="register-confirm"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Re-enter your password"
              value={form.confirmPassword}
              onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })}
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={errors.confirmPassword ? 'register-confirm-error' : undefined}
            />
            <button
              type="button"
              className="auth-password-toggle"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showConfirmPassword}
            >
              {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {errors.confirmPassword && (
            <p id="register-confirm-error" className="auth-field-error">{errors.confirmPassword}</p>
          )}
        </div>

        <button type="submit" disabled={isLoading} aria-busy={isLoading} className="auth-submit">
          {isLoading
            ? <><LoaderCircle size={18} className="auth-spinner" /> Creating account…</>
            : <>Create account <ArrowRight size={18} /></>}
        </button>
      </form>
    </AuthPageLayout>
  );
}
