import { useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, X } from 'lucide-react';

export interface AuthUser {
  email: string;
  role: 'admin';
}

interface LoginModalProps {
  needsSetup: boolean;
  onSuccess: (user: AuthUser) => void;
  onClose: () => void;
}

export function LoginModal({ needsSetup, onSuccess, onClose }: LoginModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (needsSetup && password !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = needsSetup ? '/api/auth/setup' : '/api/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        user?: AuthUser;
        error?: string;
      };

      if (!res.ok || !data.user) {
        setError(data.error || 'Không thể đăng nhập. Vui lòng kiểm tra lại.');
        return;
      }

      onSuccess(data.user);
    } catch {
      setError('Không thể kết nối máy chủ xác thực.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/45 backdrop-blur-[2px] p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div
        className="w-full max-w-sm bg-white border border-zinc-200 rounded-xl shadow-xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <div className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-zinc-100 text-zinc-900 mb-3">
              <Lock className="w-4 h-4" />
            </div>
            <h2 id="auth-modal-title" className="text-lg font-semibold text-zinc-900 tracking-tight">
              {needsSetup ? 'Tạo tài khoản quản trị' : 'Đăng nhập chỉnh sửa'}
            </h2>
            <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
              {needsSetup
                ? 'Thiết lập email và mật khẩu quản trị lần đầu để mở nút Edit nổi và vào trình chỉnh sửa.'
                : 'Đăng nhập để hiện nút Edit nổi trên trang và chỉnh sửa nội dung.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <label className="block">
            <span className="block text-xs font-medium text-zinc-700 mb-1">Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@domain.com"
              autoComplete="email"
              required
              autoFocus
              className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-md text-zinc-900 focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-zinc-700 mb-1">Mật khẩu</span>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={needsSetup ? 'Tối thiểu 6 ký tự' : '••••••••'}
                autoComplete={needsSetup ? 'new-password' : 'current-password'}
                minLength={needsSetup ? 6 : undefined}
                required
                className="w-full px-3 py-2 pr-9 text-sm bg-white border border-zinc-200 rounded-md text-zinc-900 focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-700"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </label>

          {needsSetup && (
            <label className="block">
              <span className="block text-xs font-medium text-zinc-700 mb-1">Xác nhận mật khẩu</span>
              <input
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu"
                autoComplete="new-password"
                minLength={6}
                required
                className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-md text-zinc-900 focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600"
              />
            </label>
          )}

          {error && (
            <div
              role="alert"
              className="px-3 py-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 text-sm font-medium text-white bg-orange-700 rounded-md hover:bg-orange-800 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {submitting
              ? 'Đang xử lý…'
              : needsSetup
                ? 'Tạo tài khoản & đăng nhập'
                : 'Đăng nhập'}
          </button>
        </form>
      </div>
    </div>
  );
}
