import { Link } from "react-router-dom";
import { FiArrowLeft, FiHeart } from "react-icons/fi";

function About() {
  return (
    <main dir="rtl" className="min-h-screen bg-[#FFF9F5]">
      <section className="px-5 py-16 text-center md:px-12 md:py-24">
        <p className="mb-4 text-sm tracking-widest text-[#A9686C]">
          WELCOME TO POSHEN
        </p>

        <h1 className="mb-5 text-3xl font-bold text-[#3B3030] md:text-5xl">
          درباره پوشن
        </h1>

        <p className="mx-auto max-w-2xl text-sm leading-8 text-[#857676] md:text-base">
          پوشن، برای لحظه‌هایی که می‌خواهی در خانه راحت باشی،
          آرامش رو تجربه کنی و از خودت بیشتر مراقبت کنی.
        </p>
      </section>

      <section className="bg-[#F9E9E8] px-5 py-14 md:px-12 md:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-5 flex justify-center">
            <FiHeart className="h-8 w-8 text-[#C98F92]" />
          </div>

          <h2 className="mb-6 text-2xl font-bold text-[#3B3030]">
            زیبایی در کنار آرامش
          </h2>

          <p className="text-sm leading-9 text-[#6F6060] md:text-base">
            ما در پوشن باور داریم که لباس‌های راحتی فقط برای خانه نیستند؛
            بخشی از لحظه‌های خوب و آرام زندگی ما هستند.
            هدف ما این است که انتخاب لباس خواب و لباس راحتی،
            تجربه‌ای دلنشین و لذت‌بخش باشد.
          </p>

          <p className="mt-4 text-sm leading-9 text-[#6F6060] md:text-base">
            دوست داریم وقتی از پوشن خرید می‌کنی،
            انتخابی متناسب با سلیقه و نیازت داشته باشی
            و در لحظه‌های استراحتت احساس راحتی کنی.
          </p>
        </div>
      </section>

      <section className="px-5 py-14 md:px-12 md:py-20">
        <div className="mx-auto max-w-5xl text-center">
          <h2 className="mb-10 text-2xl font-bold text-[#3B3030]">
            دنیای پوشن
          </h2>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#E9DAD5] bg-white p-6">
              <h3 className="mb-3 font-bold text-[#A9686C]">
                راحتی
              </h3>
              <p className="text-sm leading-7 text-[#857676]">
                انتخاب لباس‌هایی برای لحظه‌های استراحت و آرامش.
              </p>
            </div>

            <div className="rounded-2xl border border-[#E9DAD5] bg-white p-6">
              <h3 className="mb-3 font-bold text-[#A9686C]">
                سادگی
              </h3>
              <p className="text-sm leading-7 text-[#857676]">
                زیبایی در جزئیات و انتخاب‌های ساده و دوست‌داشتنی.
              </p>
            </div>

            <div className="rounded-2xl border border-[#E9DAD5] bg-white p-6">
              <h3 className="mb-3 font-bold text-[#A9686C]">
                حس خوب
              </h3>
              <p className="text-sm leading-7 text-[#857676]">
                اهمیت دادن به خودت، حتی در ساده‌ترین لحظه‌های روز.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="px-5 pb-16 text-center">
        <h2 className="mb-4 text-xl font-bold text-[#3B3030] md:text-2xl">
          با پوشن بیشتر آشنا شو
        </h2>

        <p className="mb-6 text-sm text-[#857676]">
          مجموعه محصولات ما رو ببین و انتخابت رو پیدا کن.
        </p>

        <Link
          to="/products"
          className="inline-flex items-center gap-2 rounded-xl bg-[#C98F92] px-7 py-3 text-sm font-medium text-white transition hover:bg-[#A9686C]"
        >
          مشاهده محصولات
          <FiArrowLeft />
        </Link>
      </section>
    </main>
  );
}

export default About;