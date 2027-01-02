import { useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import type { AuthUser } from '../types/auth';

interface LoginPageProps {
  siteName: string;
  onSuccess: (user: AuthUser) => void;
  onBackToSite: () => void;
  onNeedsSetup: () => void;
}

export function LoginPage({ siteName, onSuccess, onBackToSite, onNeedsSetup }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'cffse',
        },
        credentials: 'same-origin',
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        user?: AuthUser;
        error?: string;
        needsSetup?: boolean;
      };
      if (data.needsSetup) {
        onNeedsSetup();
        return;
      }
      if (!res.ok || !data.user) {
        setError(data.error || 'Email hoặc mật khẩu không đúng.');
        return;
      }
      onSuccess(data.user);
    } catch {
      setError('Không thể kết nối tới máy chủ.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 text-zinc-900">
      <header className="px-6 h-16 flex items-center justify-between border-b border-zinc-200/80 bg-white">
        <button
          type="button"
          onClick={onBackToSite}
          className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 hover:text-zinc-900 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại {siteName || 'trang chủ'}</span>
        </button>
        <div className="inline-flex items-center gap-1.5 text-xs text-zinc-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>PASETO v4 · bcrypt</span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white border border-zinc-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-7 pt-7 pb-5 border-b border-zinc-100">
            <div className="w-10 h-10 rounded-xl bg-zinc-100 text-zinc-800 flex items-center justify-center mb-4">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-900">
              Đăng nhập quản trị
            </h1>
            <p className="mt-1.5 text-sm text-zinc-500 leading-relaxed">
              Đăng nhập để mở trình chỉnh sửa trang và xuất bản nội dung.
            </p>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="px-7 py-6 space-y-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-zinc-700">Email</span>
              <input
                type="email"
                required
                autoFocus
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@cffse.pages.dev"
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-orange-700/20 focus:border-orange-700 transition-colors"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-zinc-700">Mật khẩu</span>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-zinc-200 rounded-lg bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-orange-700/20 focus:border-orange-700 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute inset-y-0 right-0 px-3 flex items-center text-zinc-400 hover:text-zinc-700 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>

            {error && (
              <div
                role="alert"
                className="px-3.5 py-2.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-orange-700 hover:bg-orange-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {submitting ? 'Đang xác thực...' : 'Đăng nhập'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
