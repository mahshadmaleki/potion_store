
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  FiCheck,
  FiArrowLeft,
  FiPackage,
  FiMapPin,
  FiShoppingBag,
  FiShield,
} from "react-icons/fi";
import { useAuth } from "../context/AuthContext";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

function OrderSuccess() {
  const location = useLocation();
  const { user } = useAuth();

  const order = location.state?.order;

  const [paying, setPaying] = useState(false);
  const [paymentError, setPaymentError] = useState("");

  const items = Array.isArray(order?.items) ? order.items : [];

  const formatPrice = (price) =>
    `${Number(price || 0).toLocaleString("fa-IR")} تومان`;

  const totalQuantity = items.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0
  );

  // پشتیبانی از ساختار جدید API و ساختار قدیمی
  const subtotal = Number(
    order?.subtotal ??
    order?.totalPrice ??
    0
  );

  const shippingCost = Number(
    order?.shippingCost ??
    order?.shipping_cost ??
    0
  );

  const discountAmount = Number(
    order?.discountAmount ??
    order?.discount_amount ??
    0
  );

  const finalTotal = Number(
    order?.totalAmount ??
    order?.total_amount ??
    subtotal + shippingCost - discountAmount
  );

  // اطلاعات آدرس
  const customer = order?.customer || {};
  const address = order?.address || {};

  const recipientName =
    address.recipient_name ||
    customer.fullName ||
    order?.recipientName ||
    order?.recipient_name ||
    "ثبت نشده";

  const recipientPhone =
    address.recipient_phone ||
    customer.phone ||
    order?.recipientPhone ||
    order?.recipient_phone ||
    "ثبت نشده";

  const city =
    address.city ||
    customer.city ||
    order?.city ||
    "";

  const province =
    address.province ||
    customer.province ||
    order?.province ||
    "";

  const fullAddress =
    address.full_address ||
    customer.address ||
    order?.shippingAddress ||
    order?.shipping_address ||
    "";

  const postalCode =
    address.postal_code ||
    customer.postalCode ||
    order?.postalCode ||
    order?.postal_code ||
    "";

  // درخواست پرداخت زرین‌پال برای همین سفارش
  async function handlePayment() {
    if (paying) return;

    if (!user?.token) {
      setPaymentError(
        "برای پرداخت ابتدا وارد حساب کاربری شو."
      );
      return;
    }

    if (!order?.id) {
      setPaymentError(
        "شناسه سفارش پیدا نشد. لطفاً سفارش را دوباره بررسی کن."
      );
      return;
    }

    try {
      setPaying(true);
      setPaymentError("");

      const response = await fetch(
        `${API_URL}/api/payments/zarinpal/request`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${user.token}`,
          },
          body: JSON.stringify({
            orderId: order.id,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (
        !response.ok ||
        !data.success ||
        !data.paymentUrl
      ) {
        throw new Error(
          data.message || "ساخت لینک پرداخت انجام نشد."
        );
      }

      // انتقال کاربر به درگاه پرداخت
      window.location.href = data.paymentUrl;
    } catch (error) {
      console.error("Payment request error:", error);

      setPaymentError(
        error.message || "ارتباط با درگاه پرداخت برقرار نشد."
      );

      setPaying(false);
    }
  }

  if (!order) {
    return (
      <main
        dir="rtl"
        className="flex min-h-[65vh] items-center justify-center bg-[#FFF9F5] px-4 py-12"
      >
        <div className="w-full max-w-md text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#E9DAD5] text-[#A9686C]">
            <FiPackage size={26} />
          </div>

          <h1 className="mt-6 text-xl font-medium text-[#3B3030]">
            سفارش موردنظر پیدا نشد
          </h1>

          <p className="mt-3 text-sm leading-7 text-[#857676]">
            برای مشاهده محصولات یا ثبت سفارش جدید می‌تونی به فروشگاه برگردی.
          </p>

          <Link
            to="/products"
            className="mt-7 inline-flex items-center gap-2 rounded-lg bg-[#C98F92] px-6 py-3 text-sm text-white transition hover:bg-[#A9686C]"
          >
            بازگشت به فروشگاه
            <FiArrowLeft size={16} />
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#FFF9F5] px-4 py-8 sm:py-12 md:px-8 md:py-16"
    >
      <div className="mx-auto max-w-6xl">

        {/* Brand */}
        <div className="mb-8 text-center sm:mb-12">
          <Link
            to="/"
            className="text-2xl font-semibold tracking-[0.22em] text-[#3B3030]"
          >
            POSHEN
          </Link>

          <p className="mt-2 text-[10px] tracking-[0.25em] text-[#A9686C]">
            YOUR MOMENT OF COMFORT
          </p>
        </div>

        {/* Order message */}
        <section className="overflow-hidden rounded-2xl border border-[#E9DAD5] bg-white">
          <div className="px-5 py-9 text-center sm:px-10 sm:py-12">
            <div className="mx-auto flex h-[68px] w-[68px] items-center justify-center rounded-full border border-[#E9DAD5] bg-[#FFF9F5]">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F3E2DF] text-[#A9686C]">
                <FiCheck size={25} strokeWidth={1.8} />
              </div>
            </div>

            <p className="mt-6 text-[10px] tracking-[0.22em] text-[#A9686C]">
              ORDER CONFIRMED
            </p>

            <h1 className="mt-3 text-xl font-medium leading-relaxed text-[#3B3030] sm:text-2xl">
              ممنون از انتخابت
            </h1>

            <p className="mx-auto mt-3 max-w-md text-sm leading-8 text-[#857676]">
              سفارش تو با موفقیت ثبت شد. برای نهایی شدن سفارش،
              پرداخت آنلاین رو انجام بده.
            </p>

            <div className="mx-auto mt-7 max-w-sm border-y border-[#E9DAD5] py-4">
              <p className="text-xs text-[#857676]">
                شماره سفارش
              </p>

              <p
                dir="ltr"
                className="mt-2 text-sm font-medium tracking-wider text-[#3B3030]"
              >
                {order.orderNumber || order.order_number || "—"}
              </p>
            </div>
          </div>

          {/* Order details */}
          <div className="border-t border-[#E9DAD5] bg-[#FFFCFA] px-5 py-7 sm:px-10 sm:py-9">
            <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-10">

              {/* Products */}
              <section>
                <div className="mb-5 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#3B3030]">
                    جزئیات سفارش
                  </h2>

                  <span className="text-xs text-[#857676]">
                    {totalQuantity.toLocaleString("fa-IR")} عدد محصول
                  </span>
                </div>

                <div className="space-y-5">
                  {items.length > 0 ? (
                    items.map((item, index) => {
                      const variant =
                        item.productVariant ||
                        item.product_variant ||
                        "";

                      const variantParts = variant.split(" - ");

                      const itemName =
                        item.name ||
                        item.productName ||
                        item.product_name ||
                        "محصول";

                      const image =
                        item.image ||
                        item.productImage ||
                        item.product_image ||
                        "";

                      const quantity = Number(item.quantity || 0);

                      const unitPrice = Number(
                        item.unitPrice ??
                        item.unit_price ??
                        item.priceValue ??
                        0
                      );

                      const itemTotal = Number(
                        item.totalPrice ??
                        item.total_price ??
                        unitPrice * quantity
                      );

                      return (
                        <div
                          key={`${item.productId || item.product_id || index}-${index}`}
                          className="flex items-start gap-3"
                        >
                          <div className="flex h-[88px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#F9E9E8]">
                            {image ? (
                              <img
                                src={image}
                                alt={itemName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <FiShoppingBag
                                size={23}
                                className="text-[#C98F92]"
                              />
                            )}
                          </div>

                          <div className="flex min-w-0 flex-1 flex-col justify-between self-stretch py-1">
                            <div>
                              <h3 className="text-sm font-medium leading-6 text-[#3B3030]">
                                {itemName}
                              </h3>

                              {variant && (
                                <p className="mt-1 text-xs leading-6 text-[#857676]">
                                  {variantParts.length > 1 ? (
                                    <>
                                      رنگ: {variantParts[0]}
                                      <span className="mx-2 text-[#D6C5C0]">
                                        |
                                      </span>
                                      سایز: {variantParts[1]}
                                    </>
                                  ) : (
                                    variant
                                  )}
                                </p>
                              )}
                            </div>

                            <p className="mt-2 text-xs text-[#857676]">
                              تعداد: {quantity.toLocaleString("fa-IR")}
                            </p>
                          </div>

                          <p className="shrink-0 pt-1 text-xs font-medium leading-6 text-[#3B3030]">
                            {formatPrice(itemTotal)}
                          </p>
                        </div>
                      );
                    })
                  ) : (
                    <p className="text-sm text-[#857676]">
                      اطلاعات محصولات سفارش در دسترس نیست.
                    </p>
                  )}
                </div>
              </section>

              {/* Delivery and total */}
              <section className="border-t border-[#E9DAD5] pt-7 md:border-r md:border-t-0 md:pr-8 md:pt-0">
                <h2 className="mb-5 text-sm font-semibold text-[#3B3030]">
                  اطلاعات تحویل
                </h2>

                <div className="space-y-4">
                  <div>
                    <p className="text-xs text-[#857676]">
                      تحویل گیرنده
                    </p>

                    <p className="mt-1.5 text-sm text-[#3B3030]">
                      {recipientName}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-[#857676]">
                      شماره موبایل
                    </p>

                    <p
                      dir="ltr"
                      className="mt-1.5 text-right text-sm text-[#3B3030]"
                    >
                      {recipientPhone}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-[#857676]">
                      نشانی ارسال
                    </p>

                    <div className="mt-1.5 flex items-start gap-2">
                      <FiMapPin
                        className="mt-1 shrink-0 text-[#A9686C]"
                        size={15}
                      />

                      <p className="text-sm leading-7 text-[#3B3030]">
                        {[province, city, fullAddress]
                          .filter(Boolean)
                          .join("، ") || "نشانی ثبت‌شده"}
                      </p>
                    </div>

                    {postalCode && (
                      <p className="mt-2 text-xs text-[#857676]">
                        کد پستی: {postalCode}
                      </p>
                    )}
                  </div>
                </div>

                {/* Price summary */}
                <div className="mt-7 border-t border-[#E9DAD5] pt-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm text-[#857676]">
                      مبلغ محصولات
                    </span>

                    <span className="text-sm text-[#3B3030]">
                      {formatPrice(subtotal)}
                    </span>
                  </div>

                  {discountAmount > 0 && (
                    <div className="mt-4 flex items-center justify-between gap-3">
                      <span className="text-sm text-[#857676]">
                        تخفیف
                      </span>

                      <span className="text-sm text-[#3B3030]">
                        {formatPrice(discountAmount)}
                      </span>
                    </div>
                  )}

                  <div className="mt-4 flex items-center justify-between gap-3">
                    <span className="text-sm text-[#857676]">
                      هزینه ارسال
                    </span>

                    <span className="text-sm text-[#3B3030]">
                      {formatPrice(shippingCost)}
                    </span>
                  </div>

                  <div className="my-5 border-t border-dashed border-[#E9DAD5]" />

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-[#3B3030]">
                      مبلغ نهایی
                    </span>

                    <span className="text-base font-semibold text-[#A9686C]">
                      {formatPrice(finalTotal)}
                    </span>
                  </div>
                </div>
              </section>
            </div>
          </div>

          {/* Payment and footer actions */}
          <div className="border-t border-[#E9DAD5] bg-white px-5 py-6 sm:px-10">
            <div className="mx-auto flex max-w-md flex-col gap-3">

              <button
                type="button"
                onClick={handlePayment}
                disabled={paying}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#C98F92] px-7 py-4 text-sm font-medium text-white transition hover:bg-[#A9686C] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {paying
                  ? "در حال اتصال به درگاه پرداخت..."
                  : "پرداخت آنلاین سفارش"}

                {!paying && <FiArrowLeft size={16} />}
              </button>

              {paymentError && (
                <p
                  role="alert"
                  className="rounded-lg bg-red-50 px-4 py-3 text-center text-xs leading-6 text-red-600"
                >
                  {paymentError}
                </p>
              )}

              <div className="flex items-center justify-center gap-2 text-xs text-[#857676]">
                <FiShield size={15} />
                پرداخت امن از طریق درگاه زرین‌پال
              </div>

              <div className="mt-3 flex flex-col-reverse items-center justify-between gap-4 sm:flex-row">
                <Link
                  to="/"
                  className="text-xs text-[#857676] transition hover:text-[#A9686C]"
                >
                  بازگشت به صفحه اصلی
                </Link>

                <Link
                  to="/products"
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E9DAD5] px-6 py-3.5 text-sm font-medium text-[#A9686C] transition hover:bg-[#FFF9F5] sm:w-auto"
                >
                  <FiShoppingBag size={17} />
                  ادامه خرید
                  <FiArrowLeft size={15} />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <p className="mt-6 text-center text-[11px] tracking-wide text-[#A89A95]">
          POSHEN · MADE FOR YOUR COMFORT
        </p>
      </div>
    </main>
  );
}

export default OrderSuccess;
