import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';
import Input from '@/components/common/Input';
import Button from '@/components/common/Button';
import { useAuthStore } from '@/store/authStore';
import type { AxiosError } from 'axios';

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
    { label: 'At least 8 characters', met: form.password.length >= 8 },
    { label: 'Contains uppercase letter', met: /[A-Z]/.test(form.password) },
    { label: 'Contains a number', met: /\d/.test(form.password) },
  ];

  function validate(): boolean {
    const newErrors: Record<string, string> = {};
    if (!form.name.trim()) {
      newErrors.name = 'Name is required';
    } else if (form.name.trim().length < 2) {
      newErrors.name = 'Name must be at least 2 characters';
    }
    if (!form.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      newErrors.email = 'Enter a valid email address';
    }
    if (!form.password) {
      newErrors.password = 'Password is required';
    } else if (form.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }
    if (!form.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (form.password !== form.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const axiosErr = err as AxiosError<ApiErrorResponse>;
      const msg = axiosErr.response?.data?.message || 'Registration failed. Please try again.';
      setServerError(msg);
    }
  }

  return (
    <div className="min-h-screen flex bg-bg-primary">
      {/* Left — Branding Panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden items-center justify-center">
        <div className="absolute inset-0 bg-bg-secondary" />
        <div className="absolute top-1/3 right-1/4 w-96 h-96 rounded-full bg-brand-violet/8 blur-[120px]" />
        <div className="absolute bottom-1/3 left-1/4 w-80 h-80 rounded-full bg-brand-pink/10 blur-[100px]" />

        <div className="relative z-10 max-w-md px-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          >
            <h1 className="text-4xl font-bold mb-3">
              <span className="gradient-text">FlowMind AI</span>
            </h1>
            <p className="text-fm-text-secondary text-lg mb-10">
              Start building intelligent workflows today.
            </p>

            {/* Decorative floating cards */}
            <div className="space-y-4">
              {[
                { color: 'from-brand-pink/20 to-brand-magenta/10', label: 'AI Agent Created', sub: 'Customer Support Bot is now active' },
                { color: 'from-brand-magenta/20 to-brand-violet/10', label: 'Workflow Completed', sub: 'Data Pipeline ran in 2.4s' },
                { color: 'from-brand-violet/20 to-brand-pink/10', label: 'Knowledge Base Updated', sub: '142 documents indexed successfully' },
              ].map((card, i) => (
                <motion.div
                  key={card.label}
                  initial={{ opacity: 0, x: -24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 + i * 0.15, duration: 0.5 }}
                  className={`p-4 rounded-xl bg-gradient-to-r ${card.color} border border-border-default backdrop-blur-sm`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-bg-primary/40 flex items-center justify-center">
                      <Sparkles size={16} className="text-brand-pink" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-fm-text-primary">{card.label}</p>
                      <p className="text-xs text-fm-text-muted">{card.sub}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Right — Register Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="w-full max-w-md"
        >
          {/* Mobile logo */}
          <div className="lg:hidden text-center mb-8">
            <h1 className="text-2xl font-bold gradient-text">FlowMind AI</h1>
          </div>

          <div className="glass-strong rounded-2xl p-8">
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-fm-text-primary">Create your account</h2>
              <p className="text-fm-text-secondary text-sm mt-1">Get started with FlowMind AI</p>
            </div>

            {serverError && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6 p-3 rounded-xl bg-status-error/10 border border-status-error/20 flex items-start gap-2.5"
              >
                <AlertCircle size={16} className="text-status-error flex-shrink-0 mt-0.5" />
                <p className="text-sm text-status-error">{serverError}</p>
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Full Name"
                type="text"
                placeholder="John Doe"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                error={errors.name}
                autoComplete="name"
                autoFocus
              />

              <Input
                label="Email"
                type="email"
                placeholder="you@company.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                error={errors.email}
                autoComplete="email"
              />

              <Input
                label="Password"
                type="password"
                placeholder="Create a strong password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                error={errors.password}
                autoComplete="new-password"
              />

              {/* Password strength indicators */}
              {form.password.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {passwordChecks.map((check) => (
                    <div key={check.label} className="flex items-center gap-2">
                      <CheckCircle2
                        size={14}
                        className={check.met ? 'text-status-success' : 'text-fm-text-muted'}
                      />
                      <span className={`text-xs ${check.met ? 'text-status-success' : 'text-fm-text-muted'}`}>
                        {check.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <Input
                label="Confirm Password"
                type="password"
                placeholder="Repeat your password"
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                error={errors.confirmPassword}
                autoComplete="new-password"
              />

              <div className="pt-2">
                <Button
                  type="submit"
                  fullWidth
                  size="lg"
                  isLoading={isLoading}
                >
                  Create Account
                </Button>
              </div>
            </form>

            <p className="mt-6 text-center text-sm text-fm-text-muted">
              Already have an account?{' '}
              <Link
                to="/login"
                className="text-brand-pink hover:text-brand-pink-hover font-medium transition-colors"
              >
                Sign in
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

