
import { Link } from "react-router-dom";
import {
  FiRefreshCw,
  FiPackage,
  FiCheckCircle,
  FiAlertCircle,
  FiClock,
  FiArrowLeft,
  FiMessageCircle,
  FiClipboard,
} from "react-icons/fi";

const returnSteps = [
  {
    number: "۰۱",
    title: "ارتباط با پشتیبانی",
    description:
      "پیش از ارسال کالا، از طریق صفحه تماس با ما درخواستت رو ثبت کن و شماره سفارش و دلیل درخواست رو توضیح بده.",
  },
  {
    number: "۰۲",
    title: "بررسی درخواست",
    description:
      "درخواستت بر اساس شرایط بازگشت فروشگاه و وضعیت محصول بررسی می‌شه. قبل از دریافت راهنمایی، کالا رو ارسال نکن.",
  },
  {
    number: "۰۳",
    title: "دریافت راهنمای ارسال",
    description:
      "اگر درخواستت تأیید شد، روش و نشانی ارسال کالا و مراحل بعدی بهت اطلاع داده می‌شه.",
  },
  {
    number: "۰۴",
    title: "بررسی نهایی",
    description:
      "پس از دریافت کالا و بررسی شرایط آن، نتیجه درخواست و مراحل بعدی بهت اعلام می‌شه.",
  },
];

const returnConditions = [
  {
    icon: FiPackage,
    title: "وضعیت کالا",
    description:
      "کالا باید همراه با بسته‌بندی و متعلقات اصلی ارائه بشه. شرایط دقیق پذیرش به نوع محصول و سیاست بازگشت فروشگاه بستگی داره.",
  },
  {
    icon: FiCheckCircle,
    title: "مغایرت یا ایراد محصول",
    description:
      "اگر کالا آسیب‌دیده، معیوب یا مغایر با سفارش دریافت کردی، در اولین فرصت موضوع رو همراه با شماره سفارش و توضیحات برای پشتیبانی بفرست.",
  },
  {
    icon: FiClock,
    title: "مهلت ثبت درخواست",
    description:
      "مهلت مجاز ثبت درخواست باید مطابق سیاست رسمی فروشگاه تعیین و پیش از خرید به مشتری اعلام بشه. برای اطلاع از مهلت فعلی، با پشتیبانی تماس بگیر.",
  },
  {
    icon: FiClipboard,
    title: "مدارک موردنیاز",
    description:
      "شماره سفارش و شرح مشکل رو آماده داشته باش. در صورت وجود ایراد یا مغایرت، ممکنه برای بررسی ازت تصویر محصول درخواست بشه.",
  },
];

function Returns() {
  return (
    <main dir="rtl" className="min-h-screen bg-[#FFF9F5] pb-16">
      {/* Hero */}
      <section className="px-4 pb-10 pt-8 sm:px-8 sm:pb-14 sm:pt-12">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[28px] bg-[#F9E9E8] px-5 py-12 sm:rounded-[36px] sm:px-12 sm:py-16 lg:px-20">
          <div className="pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full border border-[#C98F92]/30 sm:h-72 sm:w-72" />
          <div className="pointer-events-none absolute -left-5 -top-5 h-32 w-32 rounded-full border border-[#C98F92]/20 sm:h-48 sm:w-48" />

          <div className="relative z-10 max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#C98F92]/30 bg-white/50 px-4 py-2 text-xs text-[#A9686C]">
              <FiRefreshCw size={15} />
              خرید مطمئن‌تر، با خیال آسوده
            </div>

            <h1 className="text-3xl font-semibold leading-relaxed text-[#3B3030] sm:text-5xl">
              شرایط بازگشت کالا
            </h1>

            <p className="mt-4 max-w-lg text-sm leading-8 text-[#857676] sm:text-base">
              رضایت تو برای ما مهمه. این راهنما بهت کمک می‌کنه
              با مراحل ثبت درخواست بازگشت و نکات مهم اون آشنا بشی.
            </p>

            <a
              href="#return-conditions"
              className="mt-7 inline-flex items-center gap-3 rounded-xl bg-[#A9686C] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#89545A]"
            >
              مطالعه شرایط
              <FiArrowLeft size={16} />
            </a>
          </div>
        </div>
      </section>

      {/* Conditions */}
      <section
        id="return-conditions"
        className="mx-auto max-w-6xl px-4 sm:px-8"
      >
        <div className="mb-8">
          <p className="text-xs font-medium tracking-widest text-[#A9686C]">
            RETURN POLICY
          </p>
          <h2 className="mt-2 text-xl font-semibold text-[#3B3030] sm:text-2xl">
            پیش از ثبت درخواست بخون
          </h2>
          <p className="mt-3 text-sm leading-7 text-[#857676]">
            برای اینکه درخواستت راحت‌تر بررسی بشه، این موارد رو در نظر داشته باش.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {returnConditions.map((condition) => {
            const Icon = condition.icon;

            return (
              <article
                key={condition.title}
                className="rounded-2xl border border-[#E9DAD5] bg-white p-5 transition duration-300 hover:-translate-y-1 hover:shadow-md sm:p-6"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F9E9E8] text-[#A9686C]">
                  <Icon size={22} />
                </div>

                <h3 className="mt-5 font-semibold text-[#3B3030]">
                  {condition.title}
                </h3>

                <p className="mt-3 text-sm leading-8 text-[#857676]">
                  {condition.description}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Process */}
      <section className="mx-auto mt-14 max-w-6xl px-4 sm:px-8">
        <div className="mb-8">
          <p className="text-xs font-medium tracking-widest text-[#A9686C]">
            HOW TO RETURN
          </p>
          <h2 className="mt-2 text-xl font-semibold text-[#3B3030] sm:text-2xl">
            مراحل ثبت درخواست
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {returnSteps.map((step) => (
            <article
              key={step.number}
              className="rounded-2xl bg-[#F9E9E8]/70 p-5 sm:p-6"
            >
              <span className="text-sm tracking-widest text-[#A9686C]">
                {step.number}
              </span>

              <h3 className="mt-4 font-semibold text-[#3B3030]">
                {step.title}
              </h3>

              <p className="mt-3 text-sm leading-8 text-[#857676]">
                {step.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Important note */}
      <section className="mx-auto mt-10 max-w-6xl px-4 sm:px-8">
        <div className="flex items-start gap-3 rounded-2xl border border-[#E9DAD5] bg-white p-5 sm:p-6">
          <FiAlertCircle
            size={22}
            className="mt-1 shrink-0 text-[#A9686C]"
          />

          <div>
            <h3 className="font-semibold text-[#3B3030]">
              نکته مهم درباره لباس خواب و پوشاک
            </h3>

            <p className="mt-2 text-sm leading-8 text-[#857676]">
              به دلیل ماهیت بهداشتی بعضی محصولات، شرایط بازگشت ممکنه برای
              کالاهای مختلف متفاوت باشه. استثناها و محدودیت‌ها باید شفاف،
              مطابق قوانین قابل‌اعمال و پیش از خرید به مشتری اعلام بشن.
              اگر کالا ایراد یا مغایرت داره، برای بررسی موردت با پشتیبانی
              ارتباط بگیر.
            </p>
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="mx-auto mt-10 max-w-6xl px-4 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-5 rounded-[24px] bg-[#F9E9E8] p-6 sm:flex-row sm:items-center sm:p-10">
          <div>
            <h2 className="text-xl font-semibold text-[#3B3030]">
              برای ثبت درخواست به راهنمایی نیاز داری؟
            </h2>

            <p className="mt-2 text-sm leading-8 text-[#857676]">
              جزئیات سفارش و دلیل درخواستت رو برای پشتیبانی بفرست.
            </p>
          </div>

          <Link
            to="/contact"
            className="inline-flex shrink-0 items-center gap-3 rounded-xl bg-[#A9686C] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#89545A]"
          >
            تماس با ما
            <FiMessageCircle size={16} />
          </Link>
        </div>
      </section>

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

export default Returns;
