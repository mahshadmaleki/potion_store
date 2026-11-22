
import { Link } from "react-router-dom";
import {
  FiTruck,
  FiPackage,
  FiMapPin,
  FiClock,
  FiArrowLeft,
  FiCheckCircle,
  FiMessageCircle,
} from "react-icons/fi";

const shippingSteps = [
  {
    icon: FiCheckCircle,
    number: "۰۱",
    title: "ثبت سفارش",
    description:
      "محصولات موردنظرت رو انتخاب کن و مراحل ثبت سفارش رو تکمیل کن.",
  },
  {
    icon: FiPackage,
    number: "۰۲",
    title: "آماده‌سازی بسته",
    description:
      "سفارش پس از بررسی، برای بسته‌بندی و ارسال آماده می‌شه.",
  },
  {
    icon: FiTruck,
    number: "۰۳",
    title: "تحویل به ارسال‌کننده",
    description:
      "پس از ارسال، اطلاعات پیگیری در صورت ارائه توسط روش ارسال در اختیارت قرار می‌گیره.",
  },
  {
    icon: FiMapPin,
    number: "۰۴",
    title: "تحویل سفارش",
    description:
      "بسته به آدرس ثبت‌شده ارسال می‌شه؛ لطفاً هنگام ثبت سفارش اطلاعاتت رو دقیق وارد کن.",
  },
];

const shippingDetails = [
  {
    icon: FiClock,
    title: "زمان تحویل",
    description:
      "زمان تحویل به شهر مقصد، روش ارسال و زمان آماده‌سازی سفارش بستگی داره. زمان تقریبی باید هنگام ثبت سفارش یا از طریق پشتیبانی اعلام بشه.",
  },
  {
    icon: FiTruck,
    title: "هزینه ارسال",
    description:
      "هزینه ارسال بر اساس روش ارسال و مقصد مشخص می‌شه. مبلغ نهایی رو پیش از پرداخت در مرحله تسویه‌حساب بررسی کن.",
  },
  {
    icon: FiMapPin,
    title: "آدرس و اطلاعات گیرنده",
    description:
      "قبل از نهایی کردن سفارش، استان، شهر، آدرس دقیق، کد پستی و شماره تماس رو بررسی کن تا از بروز مشکل در تحویل جلوگیری بشه.",
  },
];

function Shipping() {
  return (
    <main dir="rtl" className="min-h-screen bg-[#FFF9F5] pb-16">
      {/* Hero */}
      <section className="px-4 pb-10 pt-8 sm:px-8 sm:pb-14 sm:pt-12">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[28px] bg-[#F9E9E8] px-5 py-12 sm:rounded-[36px] sm:px-12 sm:py-16 lg:px-20">
          <div className="pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full border border-[#C98F92]/30 sm:h-72 sm:w-72" />
          <div className="pointer-events-none absolute -left-5 -top-5 h-32 w-32 rounded-full border border-[#C98F92]/20 sm:h-48 sm:w-48" />

          <div className="relative z-10 max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#C98F92]/30 bg-white/50 px-4 py-2 text-xs text-[#A9686C]">
              <FiTruck size={15} />
              از پُشن تا درِ خونه‌ات
            </div>

            <h1 className="text-3xl font-semibold leading-relaxed text-[#3B3030] sm:text-5xl">
              روش ارسال سفارش
            </h1>

            <p className="mt-4 max-w-lg text-sm leading-8 text-[#857676] sm:text-base">
              دوست داریم سفارش تو با خیال راحت به دستت برسه.
              اینجا می‌تونی با مراحل ارسال و نکات مهم تحویل سفارش آشنا بشی.
            </p>

            <a
              href="#shipping-details"
              className="mt-7 inline-flex items-center gap-3 rounded-xl bg-[#A9686C] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#89545A]"
            >
              راهنمای ارسال
              <FiArrowLeft size={16} />
            </a>
          </div>
        </div>
      </section>

      {/* Shipping process */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8">
        <div className="mb-8">
          <p className="text-xs font-medium tracking-widest text-[#A9686C]">
            HOW IT WORKS
          </p>
          <h2 className="mt-2 text-xl font-semibold text-[#3B3030] sm:text-2xl">
            سفارش تو چه مراحلی رو طی می‌کنه؟
          </h2>
          <p className="mt-3 text-sm leading-7 text-[#857676]">
            از ثبت سفارش تا رسیدن بسته به دستت
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {shippingSteps.map((step) => {
            const Icon = step.icon;

            return (
              <article
                key={step.number}
                className="rounded-2xl border border-[#E9DAD5] bg-white p-5 transition duration-300 hover:-translate-y-1 hover:shadow-md sm:p-6"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F9E9E8] text-[#A9686C]">
                    <Icon size={22} />
                  </div>
                  <span className="text-sm tracking-widest text-[#C98F92]">
                    {step.number}
                  </span>
                </div>

                <h3 className="mt-5 font-semibold text-[#3B3030]">
                  {step.title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-[#857676]">
                  {step.description}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Shipping details */}
      <section
        id="shipping-details"
        className="mx-auto mt-14 max-w-6xl px-4 sm:px-8"
      >
        <div className="mb-8">
          <p className="text-xs font-medium tracking-widest text-[#A9686C]">
            SHIPPING INFORMATION
          </p>
          <h2 className="mt-2 text-xl font-semibold text-[#3B3030] sm:text-2xl">
            نکات مهم ارسال
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {shippingDetails.map((detail) => {
            const Icon = detail.icon;

            return (
              <article
                key={detail.title}
                className="rounded-2xl bg-[#F9E9E8]/70 p-5 sm:p-6"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#A9686C]">
                  <Icon size={21} />
                </div>

                <h3 className="mt-4 font-semibold text-[#3B3030]">
                  {detail.title}
                </h3>
                <p className="mt-3 text-sm leading-8 text-[#857676]">
                  {detail.description}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Important note */}
      <section className="mx-auto mt-10 max-w-6xl px-4 sm:px-8">
        <div className="flex items-start gap-3 rounded-2xl border border-[#E9DAD5] bg-white p-5 sm:p-6">
          <FiMessageCircle
            size={22}
            className="mt-1 shrink-0 text-[#A9686C]"
          />
          <div>
            <h3 className="font-semibold text-[#3B3030]">
              درباره سفارش خودت سؤالی داری؟
            </h3>
            <p className="mt-2 text-sm leading-8 text-[#857676]">
              اگر درباره زمان تحویل، هزینه ارسال یا وضعیت سفارشت سؤالی داری،
              از صفحه تماس با ما پیام بده تا راهنمایی‌ات کنیم.
            </p>

            <Link
              to="/contact"
              className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-[#A9686C] transition hover:text-[#89545A]"
            >
              ارتباط با پشتیبانی
              <FiArrowLeft size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ link */}
      <div className="mt-10 text-center">
        <Link
          to="/faq"
          className="inline-flex items-center gap-2 text-sm text-[#857676] transition hover:text-[#A9686C]"
        >
          مشاهده سؤالات متداول
          <FiArrowLeft size={15} />
        </Link>
      </div>
    </main>
  );
}

export default Shipping;
