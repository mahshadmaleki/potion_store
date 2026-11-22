
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowLeft,
  FiArrowDown,
  FiHeart,
} from "react-icons/fi";
import ProductCard from "../components/ProductCard";

const SERVER_URL = "http://localhost:5000";
const API_URL = `${SERVER_URL}/api`;

function imageUrl(image) {
  if (!image) return "";
  return image.startsWith("http") ? image : `${SERVER_URL}${image}`;
}

function NewCollection() {
  const [collection, setCollection] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchCollection = async () => {
      try {
        setLoading(true);
        setError("");

        // دریافت کالکشن‌های فعال پنل مدیریت
        const response = await fetch(`${API_URL}/collections`);

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "دریافت کالکشن‌ها ناموفق بود");
        }

        const collections = data.collections || [];

        if (!collections.length) {
          if (isMounted) {
            setCollection(null);
            setProducts([]);
          }
          return;
        }

        // انتخاب اولین کالکشن فعال بر اساس ترتیب نمایش
        const selectedCollection = [...collections].sort(
          (a, b) =>
            Number(a.sort_order || 0) - Number(b.sort_order || 0)
        )[0];

        // دریافت جزئیات کالکشن و محصولات انتخاب‌شده
        const detailResponse = await fetch(
          `${API_URL}/collections/${encodeURIComponent(selectedCollection.slug)}`
        );

        const detailData = await detailResponse.json();

        if (!detailResponse.ok || !detailData.success) {
          throw new Error(
            detailData.message || "دریافت محصولات کالکشن ناموفق بود"
          );
        }

        if (isMounted) {
          setCollection(detailData.collection);
          setProducts(detailData.products || []);
        }
      } catch (err) {
        console.error("NewCollection error:", err);

        if (isMounted) {
          setError(err.message || "خطا در دریافت کالکشن");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchCollection();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <main dir="rtl" className="min-h-screen bg-[#FFF9F5]">

      {loading ? (
        <div className="flex min-h-[60vh] items-center justify-center text-sm text-[#A9686C]">
          در حال دریافت کالکشن...
        </div>
      ) : error ? (
        <div className="mx-auto max-w-3xl px-4 py-24 text-center">
          <p className="text-sm text-red-600">{error}</p>
          <Link
            to="/products"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#A9686C] px-5 py-3 text-xs text-white"
          >
            مشاهده محصولات
            <FiArrowLeft />
          </Link>
        </div>
      ) : !collection ? (
        <div className="mx-auto max-w-3xl px-4 py-24 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#F9E9E8]">
            <FiHeart className="h-7 w-7 text-[#C98F92]" />
          </div>

          <h2 className="text-xl font-semibold text-[#3B3030]">
            کالکشنی برای نمایش وجود ندارد
          </h2>

          <p className="mt-3 text-sm leading-7 text-[#857676]">
            هنوز کالکشن فعالی در پنل مدیریت ثبت نشده است.
          </p>

          <Link
            to="/products"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#C98F92] px-5 py-3 text-xs text-white"
          >
            مشاهده همه محصولات
            <FiArrowLeft />
          </Link>
        </div>
      ) : (
        <>
          {/* بنر اصلی کالکشن */}
          <section className="px-3 pb-10 pt-5 sm:px-8 sm:pb-14 sm:pt-8">
            <div className="relative mx-auto flex min-h-[430px] max-w-7xl items-center overflow-hidden rounded-[24px] bg-[#F3E2DF] sm:min-h-[480px] sm:rounded-[32px] lg:min-h-[560px]">

              {collection.image && (
                <img
                  src={imageUrl(collection.image)}
                  alt={collection.title}
                  className="absolute inset-0 h-full w-full object-cover object-[65%_center] sm:object-center"
                />
              )}

              <div className="absolute inset-0 bg-gradient-to-l from-[#FFF9F5]/95 via-[#FFF9F5]/80 to-[#FFF9F5]/10 sm:from-[#FFF9F5]/95 sm:via-[#FFF9F5]/75 sm:to-transparent" />

              <div className="pointer-events-none absolute -left-20 -top-20 h-56 w-56 rounded-full border border-[#C98F92]/30 sm:h-80 sm:w-80" />

              <div className="pointer-events-none absolute -left-8 -top-8 h-40 w-40 rounded-full border border-[#C98F92]/20 sm:h-60 sm:w-60" />

              <div className="relative z-10 max-w-xl px-6 py-12 sm:px-12 lg:px-16">

                <p className="mb-5 text-[10px] font-medium tracking-[0.3em] text-[#A9686C] sm:text-xs">
                  POSHEN · THE NEW EDIT
                </p>

                <h1 className="text-3xl font-semibold leading-[1.8] text-[#3B3030] sm:text-5xl sm:leading-[1.7] lg:text-6xl">
                  {collection.title}
                  {collection.subtitle && (
                    <>
                      <br />
                      <span className="font-normal text-[#A9686C]">
                        {collection.subtitle}
                      </span>
                    </>
                  )}
                </h1>

                {collection.description && (
                  <p className="mt-4 max-w-sm text-xs leading-7 text-[#857676] sm:text-sm sm:leading-8">
                    {collection.description}
                  </p>
                )}

                <a
                  href="#new-products"
                  className="mt-7 inline-flex items-center gap-3 rounded-xl bg-[#A9686C] px-5 py-3 text-xs font-medium text-white shadow-sm transition hover:bg-[#89545A] sm:px-6 sm:py-3.5 sm:text-sm"
                >
                  {collection.button_text || "کشف کالکشن"}
                  <FiArrowLeft size={16} />
                </a>

                <div className="mt-8 flex items-center gap-2 text-[10px] text-[#A9686C] sm:text-xs">
                  <span className="h-px w-8 bg-[#C98F92]" />
                  برای لحظه‌های خودت
                </div>
              </div>

              <div className="pointer-events-none absolute bottom-6 left-6 hidden flex-col items-center gap-2 text-[#A9686C]/80 sm:flex">
                <span className="text-[9px] tracking-[0.25em]">
                  DISCOVER
                </span>
                <FiArrowDown size={16} />
              </div>
            </div>
          </section>

          {/* معرفی کالکشن */}
          <section className="mx-auto max-w-7xl px-4 pb-7 sm:px-8 sm:pb-10">
            <div className="flex flex-col gap-4 border-b border-[#E9DAD5] pb-6 sm:flex-row sm:items-end sm:justify-between">

              <div>
                <p className="mb-2 text-[10px] tracking-[0.25em] text-[#A9686C] sm:text-xs">
                  CURATED FOR YOU
                </p>

                <h2 className="text-xl font-semibold text-[#3B3030] sm:text-2xl">
                  {collection.title}
                </h2>

                <p className="mt-2 text-xs leading-6 text-[#857676] sm:text-sm">
                  {collection.subtitle || "انتخاب‌هایی برای لحظه‌های آرام تو"}
                </p>
              </div>

              <div className="flex items-center gap-2 self-start rounded-full bg-[#F9E9E8] px-3 py-2 text-xs text-[#A9686C] sm:self-auto">
                <FiHeart size={14} />
                <span>
                  {products.length.toLocaleString("fa-IR")} محصول منتخب
                </span>
              </div>
            </div>
          </section>

          {/* محصولات کالکشن */}
          <section
            id="new-products"
            className="mx-auto max-w-7xl scroll-mt-24 px-4 pb-16 sm:px-8 sm:pb-24"
          >
            {products.length > 0 ? (
              <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-4 lg:gap-x-6">
                {products.map((item) => (
                  <ProductCard key={item.id} item={item} />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-[#E9DAD5] bg-white px-5 py-14 text-center sm:py-20">
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#F9E9E8]">
                  <FiHeart className="h-7 w-7 text-[#C98F92]" />
                </div>

                <h3 className="text-base font-semibold text-[#3B3030] sm:text-lg">
                  هنوز محصولی انتخاب نشده
                </h3>

                <p className="mx-auto mt-3 max-w-sm text-xs leading-7 text-[#857676] sm:text-sm">
                  محصولات این کالکشن به‌زودی اضافه می‌شوند.
                </p>

                <Link
                  to="/products"
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#C98F92] px-5 py-3 text-xs font-medium text-white transition hover:bg-[#A9686C] sm:text-sm"
                >
                  مشاهده همه محصولات
                  <FiArrowLeft size={16} />
                </Link>
              </div>
            )}
          </section>

          {/* معرفی برند */}
          <section className="border-t border-[#E9DAD5] bg-[#F9E9E8] px-4 py-12 text-center sm:py-16">
            <p className="text-[10px] tracking-[0.25em] text-[#A9686C] sm:text-xs">
              YOUR MOMENT, YOUR POSHEN
            </p>

            <h2 className="mt-4 text-lg font-medium text-[#3B3030] sm:text-2xl">
              زیبایی، در آرام‌ترین لحظه‌هاست.
            </h2>

            <p className="mx-auto mt-3 max-w-lg text-xs leading-7 text-[#857676] sm:text-sm sm:leading-8">
              انتخاب‌هایی برای وقت‌هایی که می‌خواهی از شلوغی دنیا فاصله بگیری
              و به خودت فرصت آرامش بدهی.
            </p>
          </section>
        </>
      )}
    </main>
  );
}

export default NewCollection;
