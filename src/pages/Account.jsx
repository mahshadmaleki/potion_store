
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiUser,
  FiPackage,
  FiHeart,
  FiShoppingBag,
  FiLogOut,
  FiChevronLeft,
  FiPhone,
  FiClock,
} from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import AddressManager from "../components/AddressManager";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

function Account() {
  const { user, isLoggedIn, logout } = useAuth();
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [ordersError, setOrdersError] = useState("");

  useEffect(() => {
    if (!isLoggedIn || !user?.token) {
      navigate("/login", { replace: true });
      setLoadingOrders(false);
      return;
    }

    let isMounted = true;

    async function fetchOrders() {
      try {
        setLoadingOrders(true);
        setOrdersError("");

        const response = await fetch(`${API_URL}/api/orders/my`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${user.token}`,
          },
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "دریافت سفارش‌ها انجام نشد."
          );
        }

        if (isMounted) {
          setOrders(
            Array.isArray(data.orders) ? data.orders : []
          );
        }
      } catch (error) {
        console.error("Fetch orders error:", error);

        if (isMounted) {
          setOrdersError(
            error.message || "خطا در دریافت سفارش‌ها"
          );
          setOrders([]);
        }
      } finally {
        if (isMounted) {
          setLoadingOrders(false);
        }
      }
    }

    fetchOrders();

    return () => {
      isMounted = false;
    };
  }, [isLoggedIn, user?.token, navigate]);

 async function handleLogout() {
  try {
    await logout();
    navigate("/login", { replace: true });
  } catch (error) {
    console.error("خطا در خروج از حساب:", error);
    alert(error.message || "خروج از حساب انجام نشد.");
  }
}



  if (!isLoggedIn || !user) {
    return null;
  }

  const userName =
    user.name ||
    user.fullName ||
    user.firstName ||
    "کاربر عزیز";

  const phone =
    user.phone ||
    user.mobile ||
    user.phoneNumber ||
    "شماره‌ای ثبت نشده است";

  const menuItems = [
    {
      title: "سفارش‌های من",
      description: "مشاهده سفارش‌ها و پیگیری وضعیت آن‌ها",
      icon: FiPackage,
      to: "#orders",
    },
    {
      title: "علاقه‌مندی‌ها",
      description: "محصولاتی که ذخیره کرده‌ای",
      icon: FiHeart,
      to: "/wishlist",
    },
    {
      title: "سبد خرید",
      description: "مشاهده محصولات انتخاب‌شده",
      icon: FiShoppingBag,
      to: "/cart",
    },
  ];

  const orderStatusLabels = {
    pending: "در انتظار پرداخت",
    processing: "در حال آماده‌سازی",
    shipped: "ارسال شده",
    delivered: "تحویل داده شده",
    cancelled: "لغو شده",
  };

  function formatDate(date) {
    if (!date) return "";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return String(date);
    }

    return parsedDate.toLocaleDateString("fa-IR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#FFF9F5] px-4 py-10 md:px-8 md:py-16"
    >
      <div className="mx-auto max-w-6xl">
        {/* عنوان صفحه */}
        <div className="mb-8 text-center md:mb-12">
          <span className="mb-3 inline-block text-sm text-[#A9686C]">
            MY ACCOUNT
          </span>

          <h1 className="text-2xl font-bold text-[#3B3030] md:text-4xl">
            حساب کاربری من
          </h1>

          <p className="mt-3 text-sm leading-7 text-[#857676] md:text-base">
            خوش اومدی به دنیای پُشن؛ اینجا می‌تونی حساب و سفارش‌هات رو مدیریت کنی.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-[280px_1fr] md:gap-8">
          {/* کارت اطلاعات کاربر */}
          <aside className="h-fit rounded-3xl border border-[#E9DAD5] bg-white p-6 shadow-sm">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#F9E9E8]">
                <FiUser className="text-[#A9686C]" size={34} />
              </div>

              <h2 className="mt-4 text-lg font-semibold text-[#3B3030]">
                {userName}
              </h2>

              <div className="mt-2 flex items-center gap-2 text-sm text-[#857676]">
                <FiPhone size={15} />
                <span dir="ltr">{phone}</span>
              </div>
            </div>

            <div className="my-6 border-t border-[#E9DAD5]" />

            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <FiUser
                  className="mt-1 shrink-0 text-[#C98F92]"
                  size={18}
                />

                <div>
                  <p className="text-xs text-[#857676]">
                    نام کاربری
                  </p>

                  <p className="mt-1 text-sm text-[#3B3030]">
                    {userName}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <FiPhone
                  className="mt-1 shrink-0 text-[#C98F92]"
                  size={18}
                />

                <div>
                  <p className="text-xs text-[#857676]">
                    شماره موبایل
                  </p>

                  <p
                    className="mt-1 text-sm text-[#3B3030]"
                    dir="ltr"
                  >
                    {phone}
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl border border-[#E9DAD5] px-4 py-3 text-sm text-[#A9686C] transition hover:bg-[#FFF9F5]"
            >
              <FiLogOut size={17} />
              خروج از حساب کاربری
            </button>
          </aside>

          {/* محتوای اصلی */}
          <main className="space-y-6">
            {/* کارت خوش‌آمدگویی */}
            <section className="overflow-hidden rounded-3xl bg-[#F9E9E8] p-6 md:p-8">
              <p className="text-sm text-[#A9686C]">
                به جمع پُشن خوش اومدی
              </p>

              <h2 className="mt-3 text-xl font-bold leading-9 text-[#3B3030] md:text-2xl">
                لحظه‌های راحتی تو از اینجا شروع می‌شن.
              </h2>

              <p className="mt-2 text-sm leading-7 text-[#857676]">
                سفارش‌هات رو ببین و محصولات موردعلاقه‌ات رو راحت‌تر پیدا کن.
              </p>

              <Link
                to="/products"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#C98F92] px-5 py-3 text-sm text-white transition hover:bg-[#A9686C]"
              >
                مشاهده محصولات
                <FiChevronLeft size={17} />
              </Link>
            </section>

            {/* میانبرهای حساب */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {menuItems.map((item) => {
                const Icon = item.icon;

                return (
                  <a
                    key={item.title}
                    href={item.to}
                    onClick={
                      item.to === "#orders"
                        ? (event) => {
                            event.preventDefault();

                            document
                              .getElementById("orders")
                              ?.scrollIntoView({
                                behavior: "smooth",
                              });
                          }
                        : undefined
                    }
                    className="group rounded-2xl border border-[#E9DAD5] bg-white p-5 transition hover:-translate-y-1 hover:shadow-md"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F9E9E8] text-[#A9686C]">
                        <Icon size={21} />
                      </div>

                      <FiChevronLeft
                        className="text-[#C98F92] transition group-hover:-translate-x-1"
                        size={19}
                      />
                    </div>

                    <h3 className="mt-4 font-semibold text-[#3B3030]">
                      {item.title}
                    </h3>

                    <p className="mt-2 text-xs leading-6 text-[#857676]">
                      {item.description}
                    </p>
                  </a>
                );
              })}
            </section>

            {/* سفارش‌ها */}
            <section
              id="orders"
              className="scroll-mt-24 rounded-3xl border border-[#E9DAD5] bg-white p-5 md:p-7"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#3B3030]">
                    سفارش‌های من
                  </h2>

                  <p className="mt-2 text-sm text-[#857676]">
                    تاریخچه خریدهای تو
                  </p>
                </div>

                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F9E9E8] text-[#A9686C]">
                  <FiPackage size={21} />
                </div>
              </div>

              <div className="my-5 border-t border-[#E9DAD5]" />

              {loadingOrders ? (
                <div className="flex flex-col items-center py-10 text-center">
                  <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#F9E9E8] border-t-[#A9686C]" />

                  <p className="mt-4 text-sm text-[#857676]">
                    در حال دریافت سفارش‌ها...
                  </p>
                </div>
              ) : ordersError ? (
                <div className="flex flex-col items-center py-8 text-center">
                  <FiPackage size={30} className="text-[#C98F92]" />

                  <p className="mt-4 text-sm leading-7 text-red-600">
                    {ordersError}
                  </p>

                  <p className="mt-2 text-xs text-[#857676]">
                    لطفاً اتصال سرور و آدرس API را بررسی کن.
                  </p>
                </div>
              ) : orders.length > 0 ? (
                <div className="space-y-4">
                  {orders.map((order, index) => (
                    <div
                      key={order.id || index}
                      className="rounded-2xl border border-[#E9DAD5] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-[#3B3030]">
                            سفارش{" "}
                            {order.order_number || order.id || index + 1}
                          </p>

                          {order.created_at && (
                            <p className="mt-2 flex items-center gap-2 text-xs text-[#857676]">
                              <FiClock size={14} />
                              {formatDate(order.created_at)}
                            </p>
                          )}
                        </div>

                        <span className="rounded-full bg-[#F9E9E8] px-3 py-2 text-xs text-[#A9686C]">
                          {orderStatusLabels[order.status] ||
                            order.status ||
                            "ثبت‌شده"}
                        </span>
                      </div>

                      {order.items?.length > 0 && (
                        <div className="mt-4 space-y-2 border-t border-[#E9DAD5] pt-3">
                          {order.items.map((item, itemIndex) => (
                            <div
                              key={item.id || itemIndex}
                              className="flex flex-wrap items-center justify-between gap-2 text-sm text-[#857676]"
                            >
                              <span>
                                {item.name}
                                {item.productVariant
                                  ? ` - ${item.productVariant}`
                                  : ""}
                                {" × "}
                                {item.quantity}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {order.total_amount != null && (
                        <p className="mt-4 border-t border-[#E9DAD5] pt-3 text-sm font-semibold text-[#3B3030]">
                          مبلغ سفارش:{" "}
                          {Number(order.total_amount).toLocaleString(
                            "fa-IR"
                          )}{" "}
                          تومان
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center py-8 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#FFF9F5] text-[#C98F92]">
                    <FiPackage size={28} />
                  </div>

                  <h3 className="mt-4 font-semibold text-[#3B3030]">
                    هنوز سفارشی ثبت نکردی
                  </h3>

                  <p className="mt-2 text-sm leading-7 text-[#857676]">
                    وقتی اولین خریدت رو انجام بدی، سفارش اینجا نمایش داده می‌شه.
                  </p>

                  <Link
                    to="/products"
                    className="mt-4 rounded-xl border border-[#C98F92] px-5 py-3 text-sm text-[#A9686C] transition hover:bg-[#FFF9F5]"
                  >
                    شروع خرید
                  </Link>
                </div>
              )}
            </section>

            {/* آدرس‌ها */}
            <AddressManager />
          </main>
        </div>
      </div>
    </div>
  );
}

export default Account;
