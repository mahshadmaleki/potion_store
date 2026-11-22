
import { useContext } from "react";
import { Link } from "react-router-dom";
import { FiTrash2, FiPlus, FiMinus, FiShoppingBag } from "react-icons/fi";
import { CartContext } from "../context/CartContext";
import Checkout from "./Checkout";

function Cart() {
  const { cartItems, removeFromCart, updateQuantity } =
    useContext(CartContext);

 const totalPrice = cartItems.reduce(
  (total, item) =>
    total + (Number(item.priceValue) || 0) * (Number(item.quantity) || 0),
  0
);

  const formatPrice = (price) =>
    `${price.toLocaleString("fa-IR")} تومان`;

  if (cartItems.length === 0) {
    return (
      <section
        dir="rtl"
        className="mx-auto flex min-h-[60vh] max-w-5xl flex-col items-center justify-center px-4 text-center"
      >
        <FiShoppingBag className="mb-5 h-14 w-14 text-[#C98F92]" />

        <h1 className="mb-3 text-2xl font-semibold text-[#3B3030]">
          سبد خریدت خالیه!
        </h1>

        <p className="mb-6 text-sm text-[#857676]">
          وقتشه یه لباس راحت و خوشگل برای خودت انتخاب کنی.
        </p>

        <Link
          to="/products"
          className="rounded-lg bg-[#C98F92] px-6 py-3 text-sm text-white transition hover:bg-[#A9686C]"
        >
          مشاهده محصولات
        </Link>
      </section>
    );
  }

  return (
    <section
      dir="rtl"
      className="mx-auto max-w-6xl px-4 py-10 md:px-8 md:py-14"
    >
      <h1 className="mb-8 text-2xl font-semibold text-[#3B3030] md:text-3xl">
        سبد خرید من
      </h1>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Product List */}
        <div className="space-y-4 lg:col-span-2">
          {cartItems.map((item) => (
            <article
          key={item.variantId}
            className="flex gap-4 rounded-xl border border-[#E9DAD5] bg-white p-3 sm:p-5"
            >
              <img
                src={item.image}
                alt={item.productName}
                className="h-32 w-24 rounded-lg object-cover sm:h-40 sm:w-32"
              />

              <div className="flex min-w-0 flex-1 flex-col">
                <h2 className="font-semibold text-[#3B3030]">
                  {item.productName}
                </h2>

                <p className="mt-2 text-sm text-[#857676]">
               رنگ: {item.selectedColor?.name || "بدون رنگ"}
                </p>

                <p className="mt-1 text-sm text-[#857676]">
                  سایز: {item.selectedSize}
                </p>

                <p className="mt-3 text-sm font-semibold text-[#A9686C]">
               قیمت واحد: {formatPrice(item.priceValue)}
                    </p>

              <p className="mt-1 text-sm text-[#3B3030]">
             جمع این محصول: {formatPrice(item.priceValue * item.quantity)}
              </p>
                <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                  <div className="flex items-center gap-3 rounded-lg border border-[#E9DAD5] px-2 py-1.5">
                    <button
                      type="button"
                      aria-label="افزایش تعداد"
                     onClick={() =>
                     updateQuantity(item.variantId, item.quantity + 1)
                         }
                      className="text-[#3B3030]"
                    >
                      <FiPlus />
                    </button>

                    <span className="min-w-4 text-center text-sm">
                      {item.quantity.toLocaleString("fa-IR")}
                    </span>

                    <button
                      type="button"
                      aria-label="کاهش تعداد"
                     onClick={() =>
                     updateQuantity(item.variantId, item.quantity - 1)
                        }
                      disabled={item.quantity <= 1}
                      className="text-[#3B3030] disabled:opacity-30"
                    >
                      <FiMinus />
                    </button>
                  </div>

                  <button
                    type="button"
                    aria-label="حذف محصول"
                   onClick={() => removeFromCart(item.variantId)}
                    className="rounded-lg p-2 text-[#A9686C] transition hover:bg-[#F9E9E8]"
                  >
                    <FiTrash2 size={18} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Order Summary */}
        <aside className="h-fit rounded-xl border border-[#E9DAD5] bg-[#FFF9F5] p-5">
          <h2 className="mb-5 text-lg font-semibold text-[#3B3030]">
            خلاصه سفارش
          </h2>

          <div className="flex justify-between gap-3 text-sm text-[#857676]">
            <span>تعداد کل محصولات</span>
            <span>
              {cartItems
                .reduce((total, item) => total + item.quantity, 0)
                .toLocaleString("fa-IR")}
            </span>
          </div>

          <div className="my-4 border-t border-[#E9DAD5]" />

          <div className="flex items-center justify-between gap-3 font-semibold text-[#3B3030]">
            <span>مبلغ کل</span>
            <span className="text-[#A9686C]">
              {formatPrice(totalPrice)}
            </span>
          </div>

        <Link
  to="/checkout"
  className="mt-6 block w-full rounded-lg bg-[#C98F92] px-4 py-3 text-center text-sm font-medium text-white transition hover:bg-[#A9686C]"
>
  ادامه فرایند خرید
</Link>

          <Link
            to="/products"
            className="mt-4 block text-center text-sm text-[#857676] hover:text-[#A9686C]"
          >
            بازگشت به فروشگاه
          </Link>
        </aside>
      </div>
    </section>
  );
}

export default Cart;
