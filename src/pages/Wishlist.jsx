
import { Link } from "react-router-dom";
import { FiHeart, FiTrash2, FiArrowLeft } from "react-icons/fi";
import { useWishlist } from "../context/WishlistContext";

function Wishlist() {
  const { wishlist, toggleWishlist } = useWishlist();

  return (
    <section
      dir="rtl"
      className="min-h-[65vh] bg-[#FFF9F5] px-4 py-8 sm:py-12"
    >
      <div className="mx-auto max-w-6xl">
        {/* عنوان صفحه */}
        <div className="mb-8 border-b border-[#E9DAD5] pb-5 sm:mb-10">
          <div className="mb-2 flex items-center gap-2 text-[#C98F92]">
            <FiHeart size={20} />
            <span className="text-sm">انتخاب‌های تو</span>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl font-semibold text-[#3B3030] sm:text-3xl">
                علاقه‌مندی‌های من
              </h1>
              <p className="mt-2 text-sm text-[#857676]">
                محصولاتی که برای خودت پسندیدی
              </p>
            </div>

            {wishlist.length > 0 && (
              <span className="rounded-full bg-[#F9E9E8] px-3 py-1.5 text-xs text-[#A9686C]">
                {wishlist.length.toLocaleString("fa-IR")} محصول
              </span>
            )}
          </div>
        </div>

        {/* سبد خالی */}
        {wishlist.length === 0 ? (
          <div className="mx-auto flex max-w-md flex-col items-center rounded-3xl border border-[#E9DAD5] bg-white px-6 py-12 text-center sm:py-16">
            <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-[#F9E9E8]">
              <FiHeart className="h-9 w-9 text-[#C98F92]" />
            </div>

            <h2 className="text-lg font-semibold text-[#3B3030]">
              هنوز چیزی انتخاب نکردی!
            </h2>

            <p className="mt-3 text-sm leading-7 text-[#857676]">
              هر محصولی رو که دوست داشتی با زدن قلبش اینجا نگه دار تا بعداً راحت پیداش کنی.
            </p>

            <Link
              to="/products"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#C98F92] px-6 py-3 text-sm text-white transition hover:bg-[#A9686C]"
            >
              دیدن محصولات
              <FiArrowLeft size={16} />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 lg:gap-6">
            {wishlist.map((item) => (
              <article
                key={item.id}
                className="group overflow-hidden rounded-2xl border border-[#E9DAD5] bg-white transition duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-[#C98F92]/10"
              >
                {/* تصویر */}
                <div className="relative overflow-hidden bg-[#F9E9E8]">
                  <Link
                    to={`/products/${item.id}`}
                    aria-label={`مشاهده ${item.productName}`}
                    className="block"
                  >
                    <img
                      src={item.image}
                      alt={item.productName}
                      className="h-44 w-full object-cover transition duration-500 group-hover:scale-105 sm:h-60 lg:h-64"
                    />
                  </Link>

                  <button
                    type="button"
                    onClick={() => toggleWishlist(item)}
                    aria-label="حذف از علاقه‌مندی‌ها"
                    className="absolute left-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-[#C98F92] shadow-sm transition hover:bg-[#C98F92] hover:text-white sm:left-3 sm:top-3"
                  >
                    <FiTrash2 size={16} />
                  </button>

                  <span className="absolute bottom-2 right-2 rounded-full bg-white/90 px-2.5 py-1 text-[10px] text-[#A9686C] backdrop-blur-sm sm:text-xs">
                    انتخاب تو ♡
                  </span>
                </div>

                {/* اطلاعات محصول */}
                <div className="p-3 sm:p-4">
                  <Link
                    to={`/products/${item.id}`}
                    className="block truncate text-sm font-medium text-[#3B3030] transition hover:text-[#A9686C] sm:text-base"
                  >
                    {item.productName}
                  </Link>

                  <p className="mt-2 text-xs font-semibold text-[#A9686C] sm:text-sm">
                    {item.price}
                  </p>

                  <Link
                    to={`/products/${item.id}`}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-[#C98F92] py-2.5 text-xs font-medium text-[#A9686C] transition hover:bg-[#C98F92] hover:text-white sm:text-sm"
                  >
                    مشاهده محصول
                    <FiArrowLeft size={15} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default Wishlist;
