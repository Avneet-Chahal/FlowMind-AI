import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, Zap, Bot, Workflow, Database } from 'lucide-react';
import Input from '@/components/common/Input';
import Button from '@/components/common/Button';
import { useAuthStore } from '@/store/authStore';
import type { AxiosError } from 'axios';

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

  function validate(): boolean {
    const newErrors: Record<string, string> = {};
    if (!form.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      newErrors.email = 'Enter a valid email address';
    }
    if (!form.password) {
      newErrors.password = 'Password is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    try {
      await login({ email: form.email, password: form.password });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const axiosErr = err as AxiosError<ApiErrorResponse>;
      const msg = axiosErr.response?.data?.message || 'Login failed. Please try again.';
      setServerError(msg);
    }
  }

  return (
    <div className="min-h-screen flex bg-bg-primary">
      {/* Left — Branding Panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden items-center justify-center">
        {/* Ambient background effects */}
        <div className="absolute inset-0 bg-bg-secondary" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-brand-pink/8 blur-[120px]" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-brand-violet/10 blur-[100px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full bg-brand-magenta/6 blur-[80px]" />

        <div className="relative z-10 max-w-md px-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          >
            <h1 className="text-4xl font-bold mb-3">
              <span className="gradient-text">FlowMind AI</span>
            </h1>
            <p className="text-fm-text-secondary text-lg mb-12">
              Enterprise AI Workflow Orchestration
            </p>

            <div className="space-y-6">
              {[
                { icon: Bot, title: 'Intelligent Agents', desc: 'Create and deploy AI agents that understand your business' },
                { icon: Workflow, title: 'Visual Workflows', desc: 'Build complex automations with a drag-and-drop builder' },
                { icon: Database, title: 'Knowledge Bases', desc: 'Upload documents and query them with RAG-powered AI' },
                { icon: Zap, title: 'Real-time Monitoring', desc: 'Track executions, errors and performance metrics' },
              ].map((feature, i) => (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + i * 0.1, duration: 0.5 }}
                  className="flex items-start gap-4"
                >
                  <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-bg-elevated border border-border-default flex items-center justify-center">
                    <feature.icon size={20} className="text-brand-pink" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-fm-text-primary">{feature.title}</h3>
                    <p className="text-xs text-fm-text-muted mt-0.5">{feature.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Right — Login Form */}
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
              <h2 className="text-2xl font-bold text-fm-text-primary">Welcome back</h2>
              <p className="text-fm-text-secondary text-sm mt-1">Sign in to your account</p>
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

            <form onSubmit={handleSubmit} className="space-y-5">
              <Input
                label="Email"
                type="email"
                placeholder="you@company.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                error={errors.email}
                autoComplete="email"
                autoFocus
              />

              <Input
                label="Password"
                type="password"
                placeholder="Enter your password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                error={errors.password}
                autoComplete="current-password"
              />

              <Button
                type="submit"
                fullWidth
                size="lg"
                isLoading={isLoading}
              >
                Sign In
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-fm-text-muted">
              Don't have an account?{' '}
              <Link
                to="/register"
                className="text-brand-pink hover:text-brand-pink-hover font-medium transition-colors"
              >
                Create one
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
