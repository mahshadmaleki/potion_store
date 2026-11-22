import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  FiUser,
  FiPhone,
  FiArrowLeft,
} from "react-icons/fi";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

function Register() {
  const location = useLocation();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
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

  async function handleSubmit(event) {
    event.preventDefault();

    const normalizedPhone = normalizePhone(phone).trim();
    const trimmedName = fullName.trim();

    if (trimmedName.length < 3) {
      setError("لطفاً نام و نام خانوادگی‌ات رو وارد کن.");
      return;
    }

    if (!/^09\d{9}$/.test(normalizedPhone)) {
      setError("لطفاً شماره موبایل معتبر وارد کن.");
      return;
    }

    const nameParts = trimmedName.split(/\s+/);
    const firstName = nameParts.shift();
    const lastName = nameParts.join(" ") || firstName;

    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/api/auth/register/request-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            first_name: firstName,
            last_name: lastName,
            phone: normalizedPhone,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || "درخواست ثبت‌نام انجام نشد."
        );
      }

      navigate("/verify-code", {
        state: {
          mode: "register",
          fullName: trimmedName,
          first_name: firstName,
          last_name: lastName,
          phone: normalizedPhone,
          verificationId: data.verificationId,
          testCode: data.testCode || null,
          from: location.state?.from || "/",
        },
      });
    } catch (err) {
      setError(
        err.message === "Failed to fetch"
          ? "ارتباط با سرور برقرار نشد. لطفاً سرور را بررسی کن."
          : err.message
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      dir="rtl"
      className="min-h-[75vh] bg-[#FFF9F5] px-4 py-12 flex items-center justify-center"
    >
      <div className="w-full max-w-md rounded-3xl border border-[#E9DAD5] bg-white p-6 shadow-sm sm:p-9">

        {/* عنوان */}
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-[#C98F92]">
            پوشن
          </h1>

          <h2 className="mt-4 text-xl font-semibold text-[#3B3030]">
            ساخت حساب کاربری
          </h2>

          <p className="mt-2 text-sm leading-7 text-[#857676]">
            اطلاعاتت رو وارد کن تا به خانواده پشن بپیوندی.
          </p>
        </div>

        <form onSubmit={handleSubmit}>

          {/* نام و نام خانوادگی */}
          <div className="mb-5">
            <label
              htmlFor="fullName"
              className="mb-2 block text-sm font-medium text-[#3B3030]"
            >
              نام و نام خانوادگی
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-[#E9DAD5] bg-[#FFF9F5] px-4 focus-within:border-[#C98F92] focus-within:ring-2 focus-within:ring-[#C98F92]/20">
              <FiUser
                className="shrink-0 text-[#A9686C]"
                size={19}
              />

              <input
                id="fullName"
                type="text"
                autoComplete="name"
                required
                value={fullName}
                onChange={(event) => {
                  setFullName(event.target.value);
                  setError("");
                }}
                placeholder="مثلاً سارا محمدی"
                className="w-full bg-transparent py-4 text-sm text-[#3B3030] outline-none placeholder:text-[#B6A6A2]"
              />
            </div>
          </div>

          {/* شماره موبایل */}
          <div className="mb-5">
            <label
              htmlFor="phone"
              className="mb-2 block text-sm font-medium text-[#3B3030]"
            >
              شماره موبایل
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-[#E9DAD5] bg-[#FFF9F5] px-4 focus-within:border-[#C98F92] focus-within:ring-2 focus-within:ring-[#C98F92]/20">
              <FiPhone
                className="shrink-0 text-[#A9686C]"
                size={19}
              />

              <input
                id="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                required
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value);
                  setError("");
                }}
                placeholder="09123456789"
                className="w-full bg-transparent py-4 text-sm text-[#3B3030] outline-none placeholder:text-[#B6A6A2]"
              />
            </div>
          </div>

          {/* پیام خطا */}
          {error && (
            <p
              role="alert"
              className="mb-4 text-sm text-red-600"
            >
              {error}
            </p>
          )}

          {/* دکمه ثبت‌نام */}
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C98F92] px-4 py-3.5 font-medium text-white transition hover:bg-[#A9686C] active:scale-[0.99] disabled:opacity-60"
          >
            {loading
              ? "در حال ارسال درخواست..."
              : "ادامه و تأیید شماره"}

            <FiArrowLeft size={18} />
          </button>
        </form>

        {/* لینک ورود */}
        <div className="mt-6 text-center text-sm text-[#857676]">
          قبلاً حساب ساختی؟

          <Link
            to="/login"
            state={{ from: location.state?.from || "/" }}
            className="mr-1 font-semibold text-[#A9686C] hover:underline"
          >
            وارد شو
          </Link>
        </div>
      </div>
    </main>
  );
}

export default Register;