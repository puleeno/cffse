import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Globe, Lock, ShieldCheck } from 'lucide-react';
import type { AuthUser, SiteBootstrapMeta } from '../types/auth';

interface SetupPageProps {
  initialSiteName: string;
  initialDomain: string;
  initialTagline: string;
  onSuccess: (user: AuthUser, siteMeta: SiteBootstrapMeta) => void;
}

function getStrength(password: string): { score: number; label: string; color: string } {
  if (!password) return { score: 0, label: '', color: 'bg-zinc-200' };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1;
  if (score <= 1) return { score: 1, label: 'Yếu', color: 'bg-red-500' };
  if (score === 2) return { score: 2, label: 'Trung bình', color: 'bg-amber-500' };
  if (score === 3) return { score: 3, label: 'Khá mạnh', color: 'bg-emerald-500' };
  return { score: 4, label: 'Rất mạnh', color: 'bg-emerald-600' };
}

export function SetupPage({
  initialSiteName,
  initialDomain,
  initialTagline,
  onSuccess,
}: SetupPageProps) {
  const [siteName, setSiteName] = useState(initialSiteName || 'cffse');
  const [domain, setDomain] = useState(initialDomain || 'cffse.pages.dev');
  const [tagline, setTagline] = useState(initialTagline || '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const strength = getStrength(password);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedSiteName = siteName.trim();
    const trimmedDomain = domain.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    const trimmedTagline = tagline.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedSiteName) {
      setError('Vui lòng nhập tên website.');
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Vui lòng nhập địa chỉ email quản trị hợp lệ.');
      return;
    }
    if (password.length < 8) {
      setError('Mật khẩu phải có ít nhất 8 ký tự.');
      return;
    }
    if (password.length > 72) {
      setError('Mật khẩu tối đa 72 ký tự.');
      return;
    }
    if (password !== confirm) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'cffse',
        },
        credentials: 'same-origin',
        body: JSON.stringify({
          siteName: trimmedSiteName,
          domain: trimmedDomain || 'cffse.pages.dev',
          tagline: trimmedTagline,
          email: trimmedEmail,
          password,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        user?: AuthUser;
        site?: SiteBootstrapMeta;
        error?: string;
      };
      if (!res.ok || !data.user) {
        setError(data.error || 'Không thể khởi tạo website và tài khoản quản trị.');
        return;
      }
      onSuccess(
        data.user,
        data.site ?? {
          siteName: trimmedSiteName,
          domain: trimmedDomain || 'cffse.pages.dev',
          tagline: trimmedTagline,
        },
      );
    } catch {
      setError('Không thể kết nối tới máy chủ.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 text-zinc-900">
      <header className="px-6 h-16 flex items-center justify-between border-b border-zinc-200/80 bg-white">
        <div className="flex items-center gap-3">
          <span className="font-display text-xl font-bold tracking-tight text-zinc-900">
            {siteName.trim() || 'cffse'}
          </span>
          <span className="text-zinc-300">/</span>
          <span className="text-xs font-medium text-zinc-500">Thiết lập ban đầu</span>
        </div>
        <div className="inline-flex items-center gap-1.5 text-xs text-zinc-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>PASETO v4 · bcrypt</span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-xl bg-white border border-zinc-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-7 pt-7 pb-5 border-b border-zinc-100">
            <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-900">
              Khởi tạo website & tài khoản quản trị
            </h1>
            <p className="mt-1.5 text-sm text-zinc-500 leading-relaxed">
              Chưa có tài khoản thật trên hệ thống. Điền thông tin cơ bản cho website và tạo tài khoản admin đầu tiên để bắt đầu sử dụng.
            </p>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="px-7 py-6 space-y-6">
            {/* Section 1: Site info */}
            <fieldset className="space-y-4">
              <legend className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                <Globe className="w-3.5 h-3.5 text-orange-700" />
                <span>1. Thông tin website</span>
              </legend>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-zinc-700">Tên website</span>
                  <input
                    type="text"
                    required
                    autoFocus
                    maxLength={80}
                    value={siteName}
                    onChange={(e) => setSiteName(e.target.value)}
                    placeholder="Ví dụ: My Brand Studio"
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-orange-700/20 focus:border-orange-700 transition-colors"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-zinc-700">Tên miền</span>
                  <input
                    type="text"
                    maxLength={120}
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    placeholder="cffse.pages.dev"
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-orange-700/20 focus:border-orange-700 transition-colors"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-zinc-700">Mô tả ngắn / Tagline SEO</span>
                <input
                  type="text"
                  maxLength={200}
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Mô tả ngắn gọn về website của bạn..."
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-orange-700/20 focus:border-orange-700 transition-colors"
                />
              </label>
            </fieldset>

            <div className="border-t border-zinc-100" />

            {/* Section 2: Admin account */}
            <fieldset className="space-y-4">
              <legend className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                <Lock className="w-3.5 h-3.5 text-orange-700" />
                <span>2. Tài khoản quản trị</span>
              </legend>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-zinc-700">Email quản trị</span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@cffse.pages.dev"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-orange-700/20 focus:border-orange-700 transition-colors"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-zinc-700">Mật khẩu</span>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        maxLength={72}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Tối thiểu 8 ký tự"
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
                </div>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-zinc-700">Xác nhận mật khẩu</span>
                  <div className="relative">
                    <input
                      type={showConfirm ? 'text' : 'password'}
                      required
                      minLength={8}
                      maxLength={72}
                      autoComplete="new-password"
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      placeholder="Nhập lại mật khẩu"
                      className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-zinc-200 rounded-lg bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-orange-700/20 focus:border-orange-700 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((prev) => !prev)}
                      aria-label={showConfirm ? 'Ẩn mật khẩu xác nhận' : 'Hiện mật khẩu xác nhận'}
                      className="absolute inset-y-0 right-0 px-3 flex items-center text-zinc-400 hover:text-zinc-700 cursor-pointer"
                    >
                      {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </label>
              </div>

              {password.length > 0 && (
                <div className="space-y-1">
                  <div className="grid grid-cols-4 gap-1">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`h-1 rounded-full transition-colors ${
                          step <= strength.score ? strength.color : 'bg-zinc-200'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    Độ mạnh: <span className="font-medium text-zinc-700">{strength.label}</span>
                  </div>
                </div>
              )}
            </fieldset>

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
              {submitting ? 'Đang khởi tạo...' : 'Hoàn tất thiết lập & Mở trình chỉnh sửa'}
            </button>

            <p className="text-[11px] leading-relaxed text-zinc-500 text-center">
              Mật khẩu được băm bằng <span className="font-medium text-zinc-700">bcrypt (cost 12)</span> và phiên đăng nhập mã hóa bằng <span className="font-medium text-zinc-700">PASETO v4.local</span> (XChaCha20 + BLAKE2b) trong HttpOnly cookie.
            </p>
          </form>
        </div>
      </main>
    </div>
  );
}
