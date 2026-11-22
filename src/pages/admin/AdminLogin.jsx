
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiLock,
  FiUser,
  FiArrowLeft,
  FiEye,
  FiEyeOff,
  FiShield,
} from "react-icons/fi";

const API = "http://localhost:5000/api";

function AdminLogin() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e) {
    e.preventDefault();
    setError("");

    try {
      setLoading(true);

      const response = await fetch(`${API}/admin/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (!response.ok || !data.success || !data.token) {
        throw new Error(data.message || "ورود ناموفق بود.");
      }

      localStorage.setItem("adminToken", data.token);
      localStorage.setItem("adminInfo", JSON.stringify(data.admin));

      navigate("/admin");
    } catch (err) {
      setError(err.message || "ارتباط با سرور برقرار نشد.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      dir="rtl"
      className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f8f1ed] px-4 py-10"
    >
      {/* پس‌زمینه تزئینی */}
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#e8c9d2]/50 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-[#ead9c5]/60 blur-3xl" />

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-[32px] border border-white/80 bg-white shadow-[0_25px_80px_rgba(111,65,83,0.13)] md:grid-cols-2">

        {/* بخش معرفی برند */}
        <section className="relative hidden min-h-[610px] flex-col justify-between overflow-hidden bg-[#86576b] p-12 text-white md:flex">
          <div className="absolute -right-24 top-20 h-80 w-80 rounded-full border border-white/10" />
          <div className="absolute -right-12 top-32 h-56 w-56 rounded-full border border-white/10" />
          <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-[#b98296]/30" />

          <div className="relative z-10">
            <p className="text-sm font-medium tracking-[0.3em] text-[#f2dce4]">
              P A S H E N
            </p>
            <div className="mt-3 h-px w-14 bg-[#e8c5d1]" />
          </div>

          <div className="relative z-10 py-10">
            <p className="mb-5 text-sm font-medium text-[#f1dce3]">
              خوش آمدید به دنیای پشن
            </p>

            <h2 className="text-4xl font-black leading-[1.8]">
              زیبایی در
              <br />
              جزئیات است.
            </h2>

            <p className="mt-6 max-w-xs text-sm leading-8 text-[#f2e4e9]">
              از اینجا می‌توانید فروشگاه پشن را مدیریت کنید؛
              محصولات، سفارش‌ها، مشتریان و محتوای سایت.
            </p>
          </div>

          <div className="relative z-10 flex items-center gap-3 border-t border-white/15 pt-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10">
              <FiShield size={19} />
            </div>
            <div>
              <p className="text-sm font-bold">ورود امن مدیران</p>
              <p className="mt-1 text-xs text-[#ead5de]">
                دسترسی اختصاصی به مدیریت فروشگاه
              </p>
            </div>
          </div>
        </section>

        {/* فرم ورود */}
        <section className="flex min-h-[610px] flex-col justify-center px-7 py-12 sm:px-12 lg:px-16">
          <div className="mb-10">
            <div className="mb-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f8e9ee] text-[#a65d7a]">
              <FiLock size={25} />
            </div>

            <p className="mb-3 text-xs font-bold tracking-widest text-[#b47a90]">
              ADMINISTRATION PANEL
            </p>

            <h1 className="text-3xl font-black text-[#543847]">
              ورود به پنل مدیریت
            </h1>

            <p className="mt-3 text-sm leading-7 text-gray-500">
              برای ادامه، اطلاعات حساب کاربری خود را وارد کنید.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            {error && (
              <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700">
                {error}
              </div>
            )}

            <div>
              <label className="mb-2 block text-sm font-bold text-[#634454]">
                نام کاربری
              </label>

              <div className="group relative">
                <FiUser className="absolute right-4 top-1/2 -translate-y-1/2 text-[#b78a9c] transition group-focus-within:text-[#a65d7a]" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="نام کاربری خود را وارد کنید"
                  autoComplete="username"
                  required
                  className="w-full rounded-2xl border border-[#eee1e6] bg-[#fdfafb] py-4 pr-12 pl-4 text-sm text-[#543847] outline-none transition placeholder:text-gray-400 focus:border-[#b47a90] focus:bg-white focus:ring-4 focus:ring-[#f7eaf0]"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-[#634454]">
                رمز عبور
              </label>

              <div className="group relative">
                <FiLock className="absolute right-4 top-1/2 -translate-y-1/2 text-[#b78a9c] transition group-focus-within:text-[#a65d7a]" />

                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="رمز عبور خود را وارد کنید"
                  autoComplete="current-password"
                  required
                  className="w-full rounded-2xl border border-[#eee1e6] bg-[#fdfafb] py-4 pr-12 pl-12 text-sm text-[#543847] outline-none transition placeholder:text-gray-400 focus:border-[#b47a90] focus:bg-white focus:ring-4 focus:ring-[#f7eaf0]"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 transition hover:text-[#a65d7a]"
                  aria-label={showPassword ? "مخفی کردن رمز" : "نمایش رمز"}
                >
                  {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="group flex w-full items-center justify-center gap-3 rounded-2xl bg-[#9b647b] py-4 font-bold text-white shadow-lg shadow-[#9b647b]/20 transition duration-300 hover:-translate-y-0.5 hover:bg-[#845269] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "در حال ورود..." : "ورود به مدیریت"}
              {!loading && (
                <FiArrowLeft className="transition group-hover:-translate-x-1" />
              )}
            </button>
          </form>

          <div className="mt-10 border-t border-[#f1e8eb] pt-6 text-center">
            <p className="text-xs text-gray-400">
              PASHEN STORE
              <span className="mx-2 text-[#d5aaba]">•</span>
              مدیریت اختصاصی فروشگاه
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

export default AdminLogin;
