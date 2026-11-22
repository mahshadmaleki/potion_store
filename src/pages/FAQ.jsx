
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  FiPlus,
  FiMinus,
  FiMessageCircle,
  FiShoppingBag,
  FiTruck,
  FiRefreshCw,
  FiCreditCard,
  FiHeart,
  FiArrowLeft,
} from "react-icons/fi";

const faqGroups = [
  {
    title: "ثبت سفارش",
    icon: FiShoppingBag,
    questions: [
      {
        question: "چطور از پُشن خرید کنم؟",
        answer:
          "محصول موردنظرت رو از فروشگاه انتخاب کن، سایز و رنگ مناسب رو مشخص کن و به سبد خرید اضافه کن. سپس وارد سبد خرید شو و مراحل ثبت سفارش رو ادامه بده.",
      },
      {
        question: "آیا برای خرید باید حساب کاربری داشته باشم؟",
        answer:
          "برای تکمیل خرید ممکنه لازم باشه وارد حساب کاربری بشی یا ثبت‌نام کنی. اگر در ورود یا ثبت سفارش مشکلی داشتی، از طریق صفحه تماس با ما با پشتیبانی ارتباط بگیر.",
      },
      {
        question: "چطور سفارشم رو پیگیری کنم؟",
        answer:
          "پس از ثبت سفارش، اطلاعات سفارش رو نگه دار. جزئیات پیگیری سفارش، بسته به امکانات فعال فروشگاه، از طریق حساب کاربری یا پشتیبانی قابل پیگیری خواهد بود.",
      },
    ],
  },
  {
    title: "ارسال و تحویل",
    icon: FiTruck,
    questions: [
      {
        question: "سفارشم چه زمانی به دستم می‌رسه؟",
        answer:
          "زمان تحویل به شهر مقصد و روش ارسال بستگی داره. برای اطلاع از جزئیات زمان ارسال، صفحه روش ارسال رو ببین.",
      },
      {
        question: "هزینه ارسال چقدره؟",
        answer:
          "هزینه ارسال به روش ارسال و مقصد بستگی داره. مبلغ نهایی باید پیش از پرداخت در مراحل ثبت سفارش بهت نمایش داده بشه.",
      },
      {
        question: "آیا امکان ارسال به شهرهای دیگه وجود داره؟",
        answer:
          "محدوده ارسال به روش‌های ارسال فعال فروشگاه بستگی داره. جزئیات شهرهای تحت پوشش رو در صفحه روش ارسال بررسی کن.",
      },
    ],
  },
  {
    title: "سایز و محصولات",
    icon: FiHeart,
    questions: [
      {
        question: "چطور سایز مناسبم رو انتخاب کنم؟",
        answer:
          "راهنمای سایز هر محصول رو بررسی کن و اندازه‌های خودت رو با جدول راهنما مقایسه کن. اگر بین دو سایز مردد بودی، قبل از خرید با پشتیبانی مشورت کن.",
      },
      {
        question: "آیا رنگ محصول در واقعیت با عکس یکسانه؟",
        answer:
          "ما تلاش می‌کنیم تصاویر تا حد ممکن به رنگ واقعی محصول نزدیک باشن؛ بااین‌حال، نور عکاسی و تنظیمات نمایشگر ممکنه باعث تفاوت جزئی در رنگ‌ها بشه.",
      },
      {
        question: "چطور از موجود بودن یک محصول مطلع بشم؟",
        answer:
          "رنگ‌ها و سایزهای قابل انتخاب رو در صفحه محصول بررسی کن. اگر گزینه‌ای قابل انتخاب نیست، ممکنه در حال حاضر موجود نباشه.",
      },
    ],
  },
  {
    title: "پرداخت و بازگشت کالا",
    icon: FiCreditCard,
    questions: [
      {
        question: "چه روش‌هایی برای پرداخت وجود داره؟",
        answer:
          "روش‌های پرداخت فعال در مرحله تسویه‌حساب نمایش داده می‌شن. پیش از نهایی کردن سفارش، مبلغ و اطلاعات پرداخت رو بررسی کن.",
      },
      {
        question: "آیا امکان تعویض یا مرجوع کردن کالا وجود داره؟",
        answer:
          "شرایط تعویض یا بازگشت کالا به نوع محصول و سیاست فروشگاه بستگی داره. لطفاً پیش از ارسال کالا، صفحه شرایط بازگشت رو مطالعه کن.",
      },
      {
        question: "اگر محصول دریافتی مشکلی داشته باشه، چیکار کنم؟",
        answer:
          "در صورت وجود ایراد یا مغایرت، در اولین فرصت با پشتیبانی تماس بگیر و شماره سفارش و توضیحات مشکل رو ارائه بده تا درخواستت بررسی بشه.",
      },
    ],
  },
];

function FAQ() {
  const [openQuestion, setOpenQuestion] = useState("0-0");
  const [search, setSearch] = useState("");

  const normalizedSearch = search.trim().toLowerCase();

  const filteredGroups = faqGroups
    .map((group, groupIndex) => ({
      ...group,
      questions: group.questions
        .map((item, questionIndex) => ({
          ...item,
          id: `${groupIndex}-${questionIndex}`,
        }))
        .filter(
          (item) =>
            item.question.toLowerCase().includes(normalizedSearch) ||
            item.answer.toLowerCase().includes(normalizedSearch)
        ),
    }))
    .filter((group) => group.questions.length > 0);

  return (
    <main dir="rtl" className="min-h-screen bg-[#FFF9F5] pb-16">
      {/* Hero */}
      <section className="px-4 pb-10 pt-8 sm:px-8 sm:pb-14 sm:pt-12">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[28px] bg-[#F9E9E8] px-5 py-12 sm:rounded-[36px] sm:px-12 sm:py-16 lg:px-20">
          <div className="pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full border border-[#C98F92]/30 sm:h-72 sm:w-72" />
          <div className="pointer-events-none absolute -left-5 -top-5 h-32 w-32 rounded-full border border-[#C98F92]/20 sm:h-48 sm:w-48" />

          <div className="relative z-10 max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#C98F92]/30 bg-white/50 px-4 py-2 text-xs text-[#A9686C]">
              <FiMessageCircle size={15} />
              همراه تو، در تمام مراحل خرید
            </div>

            <h1 className="text-3xl font-semibold leading-relaxed text-[#3B3030] sm:text-5xl">
              سؤالات متداول
            </h1>

            <p className="mt-4 max-w-lg text-sm leading-8 text-[#857676] sm:text-base">
              هر سؤالی درباره خرید، محصولات یا سفارش خودت داری،
              اینجا می‌تونی جوابش رو پیدا کنی.
            </p>

            <div className="mt-7 flex max-w-lg items-center gap-3 rounded-2xl border border-[#E9DAD5] bg-white px-4 py-3 shadow-sm focus-within:border-[#C98F92]">
              <FiMessageCircle className="shrink-0 text-[#A9686C]" size={20} />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="سؤالت رو اینجا جست‌وجو کن..."
                aria-label="جست‌وجو در سؤالات متداول"
                className="w-full bg-transparent text-sm text-[#3B3030] outline-none placeholder:text-[#B3A4A0]"
              />
            </div>

            <p className="mt-4 text-xs text-[#857676]">
              پاسخ‌هایی برای یک خرید آسوده‌تر از پُشن
            </p>
          </div>
        </div>
      </section>

      {/* Questions */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8">
        <div className="mb-8">
          <p className="text-xs font-medium tracking-widest text-[#A9686C]">
            POSHEN SUPPORT
          </p>
          <h2 className="mt-2 text-xl font-semibold text-[#3B3030] sm:text-2xl">
            چطور می‌تونیم کمکت کنیم؟
          </h2>
        </div>

        <div className="grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-12">
          {/* Categories */}
          <aside className="h-fit rounded-2xl border border-[#E9DAD5] bg-white p-4">
            <p className="mb-4 px-2 text-sm font-semibold text-[#3B3030]">
              دسته‌بندی سؤالات
            </p>

            <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
              {faqGroups.map((group) => {
                const Icon = group.icon;

                return (
                  <button
                    key={group.title}
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setOpenQuestion(
                        `${faqGroups.indexOf(group)}-0`
                      );
                    }}
                    className="flex items-center gap-2 rounded-xl px-3 py-3 text-right text-xs text-[#857676] transition hover:bg-[#FFF3F0] hover:text-[#A9686C] sm:text-sm"
                  >
                    <Icon size={17} className="shrink-0" />
                    <span>{group.title}</span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* FAQ list */}
          <div className="space-y-8">
            {filteredGroups.length > 0 ? (
              filteredGroups.map((group) => {
                const Icon = group.icon;

                return (
                  <section key={group.title}>
                    <div className="mb-3 flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F9E9E8] text-[#A9686C]">
                        <Icon size={19} />
                      </div>
                      <h3 className="font-semibold text-[#3B3030]">
                        {group.title}
                      </h3>
                    </div>

                    <div className="overflow-hidden rounded-2xl border border-[#E9DAD5] bg-white">
                      {group.questions.map((item, index) => (
                        <div
                          key={item.id}
                          className={
                            index !== group.questions.length - 1
                              ? "border-b border-[#F0E5E1]"
                              : ""
                          }
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setOpenQuestion((current) =>
                                current === item.id ? null : item.id
                              )
                            }
                            aria-expanded={openQuestion === item.id}
                            className="flex w-full items-center justify-between gap-4 px-4 py-5 text-right sm:px-6"
                          >
                            <span className="text-sm font-medium leading-7 text-[#3B3030] sm:text-base">
                              {item.question}
                            </span>

                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFF3F0] text-[#A9686C]">
                              {openQuestion === item.id ? (
                                <FiMinus size={16} />
                              ) : (
                                <FiPlus size={16} />
                              )}
                            </span>
                          </button>

                          {openQuestion === item.id && (
                            <div className="px-4 pb-5 sm:px-6">
                              <p className="border-r-2 border-[#C98F92] pr-4 text-sm leading-8 text-[#857676]">
                                {item.answer}
                              </p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                );
              })
            ) : (
              <div className="rounded-2xl border border-[#E9DAD5] bg-white px-5 py-12 text-center">
                <FiMessageCircle
                  size={32}
                  className="mx-auto text-[#C98F92]"
                />
                <h3 className="mt-4 font-semibold text-[#3B3030]">
                  سؤالی پیدا نشد
                </h3>
                <p className="mt-2 text-sm leading-7 text-[#857676]">
                  عبارت دیگه‌ای رو جست‌وجو کن یا با پشتیبانی تماس بگیر.
                </p>
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="mt-4 text-sm font-medium text-[#A9686C] underline underline-offset-4"
                >
                  پاک کردن جست‌وجو
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="mx-auto mt-14 max-w-6xl px-4 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-5 rounded-[24px] bg-[#F9E9E8] p-6 sm:flex-row sm:items-center sm:p-10">
          <div>
            <h2 className="text-xl font-semibold text-[#3B3030]">
              هنوز سؤالی داری؟
            </h2>
            <p className="mt-2 text-sm leading-7 text-[#857676]">
              ما اینجاییم تا برای یک خرید بهتر همراهت باشیم.
            </p>
          </div>

          <Link
            to="/contact"
            className="inline-flex items-center gap-3 rounded-xl bg-[#A9686C] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#89545A]"
          >
            تماس با ما
            <FiArrowLeft size={16} />
          </Link>
        </div>
      </section>
    </main>
  );
}

export default FAQ;
