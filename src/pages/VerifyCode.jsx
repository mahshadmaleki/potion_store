import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { FiShield, FiArrowRight } from "react-icons/fi";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

function VerifyCode() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();

const {
  phone,
  from,
  verificationId,
  mode,
  testCode,
} = location.state || {};

  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function normalizePhone(value = "") {
    return value
      .replace(/[۰-۹]/g, (digit) =>
        String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit))
      )
      .replace(/[٠-٩]/g, (digit) =>
        String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))
      );
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!phone || !verificationId) {
      setError("اطلاعات درخواست تأیید پیدا نشد. دوباره ثبت‌نام کن.");
      return;
    }

    if (code.length !== 6) {
      setError("کد تأیید باید ۶ رقم باشد.");
      return;
    }

    try {
      setLoading(true);
      setError("");

     const endpoint =
  mode === "login"
    ? "/api/auth/login/verify-otp"
    : "/api/auth/register/verify-otp";

const response = await fetch(`${API_URL}${endpoint}`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    verificationId,
    code,
  }),
});

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(data.message || "کد تأیید صحیح نیست.");
        return;
      }

      if (!data.token || !data.user) {
        setError("ورود به حساب انجام نشد. دوباره تلاش کن.");
        return;
      }

      login({
        ...data.user,
        token: data.token,
        fullName:
          `${data.user.first_name} ${data.user.last_name}`.trim(),
        phone: normalizePhone(data.user.phone),
      });

      const destination =
        typeof from === "string" &&
        from.startsWith("/") &&
        !from.startsWith("//")
          ? from
          : "/";

      navigate(destination, { replace: true });
    } catch (err) {
      console.error("Verify code error:", err);
      setError("ارتباط با سرور برقرار نشد. دوباره تلاش کن.");
    } finally {
      setLoading(false);
    }
  }

  if (!phone || !verificationId) {
    return (
      <main dir="rtl" className="p-10 text-center">
        <p className="mb-4">
          ابتدا ثبت‌نام رو انجام بده و کد تأیید بگیر.
        </p>
        <Link to="/register" className="text-[#A9686C]">
          رفتن به صفحه ثبت‌نام
        </Link>
      </main>
    );
  }

  return (
    <main
      dir="rtl"
      className="flex min-h-[75vh] items-center justify-center bg-[#FFF9F5] px-4 py-12"
    >
      <div className="w-full max-w-md rounded-3xl border border-[#E9DAD5] bg-white p-6 shadow-sm sm:p-9">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#F9E9E8]">
            <FiShield size={30} className="text-[#A9686C]" />
          </div>

          <h1 className="text-2xl font-bold text-[#3B3030]">
            تأیید شماره موبایل
          </h1>

     {testCode && (
  <p className="mt-3 rounded-xl bg-[#F9E9E8] p-3 text-sm text-[#A9686C]">
    کد تست شما: <strong dir="ltr">{testCode}</strong>
  </p>
)}

          <p dir="ltr" className="mt-2 font-semibold text-[#A9686C]">
            {phone}
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <label
            htmlFor="code"
            className="mb-2 block text-sm font-medium text-[#3B3030]"
          >
            کد تأیید
          </label>

          <input
            id="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            disabled={loading}
            onChange={(event) => {
              const normalized = normalizePhone(event.target.value)
                .replace(/\D/g, "")
                .slice(0, 6);

              setCode(normalized);
              setError("");
            }}
            placeholder="123456"
            className="w-full rounded-xl border border-[#E9DAD5] bg-[#FFF9F5] px-4 py-4 text-center text-xl tracking-[0.5em] outline-none focus:border-[#C98F92]"
          />

          {error && (
            <p role="alert" className="mt-3 text-sm leading-6 text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#C98F92] px-4 py-3.5 font-medium text-white transition hover:bg-[#A9686C] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "در حال بررسی..." : "تأیید و ادامه"}
            {!loading && <FiArrowRight size={18} />}
          </button>
        </form>

        <p className="mt-5 text-center text-xs leading-6 text-[#857676]">
          نسخه آزمایشی؛ کد تأیید از سرور دریافت می‌شه و پیامکی ارسال نمی‌شه.
        </p>
      </div>
    </main>
  );
}

export default VerifyCode;