import {
  FiInstagram,
  FiMessageCircle,
  FiArrowUpLeft,
} from "react-icons/fi";

function Contact() {
  const instagramUrl = "https://instagram.com/potion.storee";
  const whatsappUrl = "https://wa.me/989229029747";

  return (
    <main dir="rtl" className="min-h-screen bg-[#FFF9F5]">
      <section className="px-5 py-14 text-center md:px-12 md:py-20">
        <p className="mb-4 text-sm tracking-widest text-[#A9686C]">
          WE ARE HERE FOR YOU
        </p>

        <h1 className="mb-5 text-3xl font-bold text-[#3B3030] md:text-5xl">
          تماس با ما
        </h1>

        <p className="mx-auto max-w-xl text-sm leading-8 text-[#857676] md:text-base">
          سؤال یا پیشنهادی داری؟ برای راهنمایی خرید،
          انتخاب سایز یا پیگیری سفارش، از راه‌های زیر با ما در ارتباط باش.
        </p>
      </section>

      <section className="px-5 pb-16 md:px-12 md:pb-24">
        <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-[#E9DAD5] bg-white p-7 text-center shadow-sm md:p-9">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#F9E9E8]">
              <FiInstagram className="h-7 w-7 text-[#A9686C]" />
            </div>

            <h2 className="mb-3 text-xl font-bold text-[#3B3030]">
              اینستاگرام پشن
            </h2>

            <p className="mb-5 text-sm text-[#857676]">
              محصولات و جدیدترین مجموعه‌های پشن رو دنبال کن.
            </p>

            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#C98F92] px-6 py-3 text-sm font-medium text-[#A9686C] transition hover:bg-[#F9E9E8]"
            >
              potion.storee
              <FiArrowUpLeft />
            </a>
          </div>

          <div className="rounded-2xl border border-[#E9DAD5] bg-white p-7 text-center shadow-sm md:p-9">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#F9E9E8]">
              <FiMessageCircle className="h-7 w-7 text-[#A9686C]" />
            </div>

            <h2 className="mb-3 text-xl font-bold text-[#3B3030]">
              پشتیبانی واتساپ
            </h2>

            <p className="mb-5 text-sm leading-7 text-[#857676]">
              برای سؤال درباره محصولات و سفارش‌ها، مستقیم پیام بده.
            </p>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C98F92] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#A9686C]"
            >
              گفت‌وگو در واتساپ
              <FiArrowUpLeft />
            </a>
          </div>
        </div>

        <div className="mx-auto mt-8 max-w-4xl rounded-2xl bg-[#F9E9E8] px-6 py-7 text-center">
          <h2 className="mb-3 font-bold text-[#3B3030]">
            همراهت هستیم
          </h2>

          <p className="text-sm leading-8 text-[#857676]">
            برای اینکه بتونیم بهتر راهنماییت کنیم،
            پیام بده و موضوع سؤالت رو برامون بنویس.
          </p>
        </div>
      </section>
    </main>
  );
}

export default Contact;