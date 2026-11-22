
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { FiPhone, FiArrowLeft } from "react-icons/fi";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

function Login() {
  const location = useLocation();
  const navigate = useNavigate();

  const [phone, setPhone] = useState(location.state?.phone || "");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function normalizePhone(value) {
    return value
      .replace(/[۰-۹]/g, (digit) =>
        String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit))
      )
      .replace(/[٠-٩]/g, (digit) =>
        String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))
      );
  }

  async function handleLogin(event) {
    event.preventDefault();

    const normalizedPhone = normalizePhone(phone).trim();

    if (!/^09\d{9}$/.test(normalizedPhone)) {
      setError("لطفاً شماره موبایل معتبر وارد کن.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/api/auth/login/request-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            phone: normalizedPhone,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "درخواست ورود انجام نشد."
        );
      }

      navigate("/verify-code", {
        state: {
          phone: normalizedPhone,
          mode: "login",
          verificationId: data.verificationId,
          testCode: data.testCode || null,
          from: location.state?.from || "/",
        },
      });

    } catch (err) {
      setError(
        err.message === "Failed to fetch"
          ? "ارتباط با سرور برقرار نشد."
          : err.message
      );
    } finally {
      setLoading(false);
    }
  }

  function handlePhoneChange(event) {
    setPhone(event.target.value);
    setError("");
  }

  const inputClass =
    "w-full bg-transparent py-4 text-sm text-[#3B3030] outline-none placeholder:text-[#B6A6A2]";

  return (
    <main
      dir="rtl"
      className="flex min-h-[75vh] items-center justify-center bg-[#FFF9F5] px-4 py-12"
    >
      <div className="w-full max-w-md rounded-3xl border border-[#E9DAD5] bg-white p-6 shadow-sm sm:p-9">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-wide text-[#C98F92]">
            پوشن
          </h1>

          <p className="mt-4 text-lg font-semibold text-[#3B3030]">
            به پوشن خوش اومدی
          </p>

          <p className="mt-2 text-sm leading-7 text-[#857676]">
            برای ورود به حساب کاربریت، شماره موبایلت رو وارد کن.
          </p>
        </div>

        <form onSubmit={handleLogin}>
          <label
            htmlFor="phone"
            className="mb-2 block text-sm font-medium text-[#3B3030]"
          >
            شماره موبایل
          </label>

          <div className="flex items-center gap-3 rounded-xl border border-[#E9DAD5] bg-[#FFF9F5] px-4 transition focus-within:border-[#C98F92] focus-within:ring-2 focus-within:ring-[#C98F92]/20">
            <FiPhone
              className="shrink-0 text-[#A9686C]"
              size={19}
            />

            <input
              id="phone"
              name="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              value={phone}
              onChange={handlePhoneChange}
              placeholder="09123456789"
              className={inputClass}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "phone-error" : undefined}
            />
          </div>

          {error && (
            <p
              id="phone-error"
              role="alert"
              className="mt-2 text-sm leading-6 text-red-600"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#C98F92] px-4 py-3.5 font-medium text-white transition hover:bg-[#A9686C] active:scale-[0.99] disabled:opacity-60"
          >
            {loading ? "در حال ارسال کد..." : "ورود"}
            <FiArrowLeft size={18} />
          </button>
        </form>

        <Link
          to="/register"
          state={{
            phone,
            from: location.state?.from || "/",
          }}
          className="mt-3 flex w-full items-center justify-center rounded-xl border border-[#C98F92] px-4 py-3.5 font-medium text-[#A9686C] transition hover:bg-[#FFF3F1]"
        >
          ثبت‌نام
        </Link>

        <p className="mt-6 text-center text-xs leading-6 text-[#857676]">
          با ورود به پوشن، تجربه‌ای راحت‌تر برای خرید پوشاک راحتی خواهی داشت.
        </p>
      </div>
    </main>
  );
}

export default Login;
