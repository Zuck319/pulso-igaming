import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { cn } from '../../utils/formatters';

export const AuthModal: React.FC = () => {
  const { authModalOpen, setAuthModalOpen, loginUser, registerUser } = useApp();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res =
        mode === 'login'
          ? await loginUser({ email: email.trim(), password })
          : await registerUser({ name: name.trim(), email: email.trim(), password });

      if (res.ok) {
        setPassword('');
        setAuthModalOpen(false);
      } else {
        setError(res.error || 'Verifica tus datos.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setAuthModalOpen(false)}
          className="absolute inset-0 bg-black/75 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          className="relative z-10 w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#11141A] p-6 shadow-2xl"
        >
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                {mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
              </h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                {mode === 'login'
                  ? 'Accede a tu saldo real, apuestas y retiros SPEI.'
                  : 'Regístrate gratis para depositar y retirar premios.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAuthModalOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6B7280] hover:text-white hover:bg-white/[0.05] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 rounded-lg bg-[#0A0C10] p-1 border border-white/[0.05] mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={cn(
                'rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer',
                mode === 'login' ? 'bg-white/[0.1] text-white font-semibold' : 'text-[#6B7280] hover:text-white'
              )}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={cn(
                'rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer',
                mode === 'register' ? 'bg-white/[0.1] text-white font-semibold' : 'text-[#6B7280] hover:text-white'
              )}
            >
              Registrarme
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#9CA3AF]">Nombre completo</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Tu nombre"
                  className="w-full rounded-lg border border-white/[0.08] bg-[#0A0C10] px-3.5 py-2.5 text-sm text-white placeholder-[#4B5563] focus:border-white/[0.22] focus:outline-none"
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-medium text-[#9CA3AF]">
                {mode === 'login' ? 'Correo o usuario' : 'Correo electrónico'}
              </label>
              <input
                type={mode === 'register' ? 'email' : 'text'}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={mode === 'login' ? 'tu@correo.com o admin' : 'tu@correo.com'}
                className="w-full rounded-lg border border-white/[0.08] bg-[#0A0C10] px-3.5 py-2.5 text-sm text-white placeholder-[#4B5563] focus:border-white/[0.22] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-[#9CA3AF]">Contraseña</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-white/[0.08] bg-[#0A0C10] px-3.5 py-2.5 text-sm text-white placeholder-[#4B5563] focus:border-white/[0.22] focus:outline-none"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#FCA5A5]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#10B981] py-2.5 text-sm font-semibold text-[#06130E] hover:bg-[#34D399] transition-colors cursor-pointer disabled:opacity-50 mt-2"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
            </button>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
