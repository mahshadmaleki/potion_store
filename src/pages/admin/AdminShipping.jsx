
import { useEffect, useState } from "react";
import {
  FiSearch,
  FiPackage,
  FiTruck,
  FiCheckCircle,
  FiXCircle,
  FiEye,
  FiX,
  FiMapPin,
  FiPhone,
  FiCalendar,
  FiRefreshCw,
} from "react-icons/fi";

const API = "http://localhost:5000";

const statusTabs = [
  { value: "shipped", label: "ارسال‌شده", icon: FiTruck },
  { value: "delivered", label: "تحویل‌شده", icon: FiCheckCircle },
  { value: "cancelled", label: "لغوشده", icon: FiXCircle },
];

const statusLabels = {
  pending: "در انتظار بررسی",
  processing: "در حال آماده‌سازی",
  shipped: "ارسال شده",
  delivered: "تحویل شده",
  cancelled: "لغو شده",
};

const paymentLabels = {
  unpaid: "پرداخت نشده",
  paid: "پرداخت شده",
  failed: "ناموفق",
  refunded: "مرجوع شده",
};

const formatPrice = (price) =>
  Number(price || 0).toLocaleString("fa-IR") + " تومان";

const formatDate = (date) => {
  if (!date) return "-";
  return new Date(date).toLocaleDateString("fa-IR");
};

export default function AdminShipping() {
  const [activeTab, setActiveTab] = useState("shipped");
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(false);

  const token = localStorage.getItem("adminToken");

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };

  const loadOrders = async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        status: activeTab,
        limit: "100",
        sort: "newest",
      });

      if (search.trim()) {
        params.set("search", search.trim());
      }

      const response = await fetch(
        `${API}/api/admin/orders?${params.toString()}`,
        { headers }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "دریافت سفارش‌ها ناموفق بود");
      }

      setOrders(data.orders || []);
    } catch (err) {
      setError(err.message || "خطا در دریافت سفارش‌ها");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [activeTab]);

  const handleSearch = (e) => {
    e.preventDefault();
    loadOrders();
  };

  const openDetails = async (orderId) => {
    try {
      setDetailLoading(true);
      setSelectedOrder(null);

      const response = await fetch(
        `${API}/api/admin/orders/${orderId}`,
        { headers }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "دریافت جزئیات سفارش ناموفق بود");
      }

      setSelectedOrder(data.order);
    } catch (err) {
      setError(err.message || "خطا در دریافت جزئیات سفارش");
    } finally {
      setDetailLoading(false);
    }
  };

  const changeStatus = async (orderId, status) => {
    const confirmation =
      status === "cancelled"
        ? "از لغو این سفارش مطمئنی؟"
        : "وضعیت سفارش تغییر کند؟";

    if (!window.confirm(confirmation)) return;

    try {
      setUpdating(true);
      setError("");

      const response = await fetch(
        `${API}/api/admin/orders/${orderId}/status`,
        {
          method: "PATCH",
          headers,
          body: JSON.stringify({
            status,
            note:
              status === "cancelled"
                ? "لغو سفارش توسط مدیریت"
                : "به‌روزرسانی وضعیت سفارش توسط مدیریت",
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "تغییر وضعیت سفارش ناموفق بود");
      }

      setSelectedOrder(null);
      await loadOrders();
    } catch (err) {
      setError(err.message || "خطا در تغییر وضعیت سفارش");
    } finally {
      setUpdating(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-[#eadde0] bg-white px-4 py-3 text-sm text-[#514047] outline-none focus:border-[#bd899b]";

  return (
    <div dir="rtl" className="space-y-6 text-[#514047]">
      <div>
        <h1 className="text-xl font-bold text-[#59434d]">
          مدیریت ارسال سفارش‌ها
        </h1>
        <p className="mt-2 text-sm text-[#9b858e]">
          سفارش‌های ارسال‌شده، تحویل‌شده و لغوشده را مدیریت کن.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {statusTabs.map((tab) => {
          const Icon = tab.icon;

          return (
            <button
              key={tab.value}
              onClick={() => setActiveTab(tab.value)}
              className={`flex items-center justify-center gap-3 rounded-2xl border p-5 transition ${
                activeTab === tab.value
                  ? "border-[#c99bab] bg-[#f8edf1] text-[#80596a]"
                  : "border-[#f0e5e8] bg-white text-[#927e86] hover:bg-[#fdfafb]"
              }`}
            >
              <Icon size={20} />
              <span className="text-sm font-semibold">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-[#f0e5e8] bg-white p-4">
        <form
          onSubmit={handleSearch}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <div className="relative flex-1">
            <FiSearch className="absolute right-4 top-1/2 -translate-y-1/2 text-[#a18d95]" />
            <input
              className={`${inputClass} pr-11`}
              placeholder="جست‌وجو با شماره سفارش، نام یا شماره تماس..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="rounded-xl bg-[#a9788b] px-6 py-3 text-sm text-white hover:bg-[#94677a]"
          >
            جست‌وجو
          </button>

          <button
            type="button"
            onClick={() => {
              setSearch("");
              setTimeout(() => {
                setSearch("");
                loadOrders();
              }, 0);
            }}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#eadde0] px-5 py-3 text-sm text-[#806c75]"
          >
            <FiRefreshCw />
            پاک کردن
          </button>
        </form>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#f0e5e8] bg-white">
        <div className="flex items-center justify-between border-b border-[#f3e9ec] p-5">
          <h2 className="font-bold">
            {statusTabs.find((tab) => tab.value === activeTab)?.label}
          </h2>
          <span className="text-sm text-[#9b858e]">
            {orders.length.toLocaleString("fa-IR")} سفارش
          </span>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-[#9b858e]">
            در حال دریافت سفارش‌ها...
          </div>
        ) : orders.length === 0 ? (
          <div className="py-16 text-center">
            <FiPackage className="mx-auto mb-3 text-3xl text-[#c7aab5]" />
            <p className="text-sm text-[#9b858e]">
              سفارشی در این بخش وجود ندارد.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-right text-sm">
              <thead className="bg-[#fcf8f9] text-[#927e86]">
                <tr>
                  <th className="px-5 py-4">شماره سفارش</th>
                  <th className="px-5 py-4">مشتری</th>
                  <th className="px-5 py-4">شماره تماس</th>
                  <th className="px-5 py-4">مبلغ</th>
                  <th className="px-5 py-4">تاریخ ثبت</th>
                  <th className="px-5 py-4">وضعیت پرداخت</th>
                  <th className="px-5 py-4">جزئیات</th>
                </tr>
              </thead>

              <tbody>
                {orders.map((order) => (
                  <tr
                    key={order.id}
                    className="border-t border-[#f4ecef] hover:bg-[#fdfafb]"
                  >
                    <td className="px-5 py-4 font-semibold">
                      {order.order_number}
                    </td>
                    <td className="px-5 py-4">
                      {order.recipient_name ||
                        `${order.first_name || ""} ${order.last_name || ""}`}
                    </td>
                    <td className="px-5 py-4" dir="ltr">
                      {order.recipient_phone || order.phone || "-"}
                    </td>
                    <td className="px-5 py-4">
                      {formatPrice(order.total_amount)}
                    </td>
                    <td className="px-5 py-4">
                      {formatDate(order.created_at)}
                    </td>
                    <td className="px-5 py-4">
                      <span className="rounded-full bg-[#f8edf1] px-3 py-1 text-xs text-[#936b7b]">
                        {paymentLabels[order.payment_status] ||
                          order.payment_status}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <button
                        onClick={() => openDetails(order.id)}
                        className="flex items-center gap-2 rounded-lg bg-[#f8edf1] px-3 py-2 text-xs text-[#936b7b] hover:bg-[#f0dfe5]"
                      >
                        <FiEye />
                        مشاهده
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {detailLoading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <div className="rounded-2xl bg-white px-8 py-6 text-sm text-[#806c75]">
            در حال دریافت جزئیات سفارش...
          </div>
        </div>
      )}

      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-auto w-full max-w-3xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#f0e5e8] p-5">
              <div>
                <h2 className="font-bold">جزئیات سفارش</h2>
                <p className="mt-1 text-xs text-[#9b858e]">
                  {selectedOrder.order_number}
                </p>
              </div>

              <button
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg p-2 text-[#927e86] hover:bg-[#faf1f4]"
              >
                <FiX size={20} />
              </button>
            </div>

            <div className="max-h-[75vh] space-y-6 overflow-y-auto p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-[#fcf8f9] p-4">
                  <div className="mb-2 flex items-center gap-2 text-sm text-[#9b858e]">
                    <FiPhone />
                    شماره تماس
                  </div>
                  <p dir="ltr" className="text-right font-medium">
                    {selectedOrder.recipient_phone || "-"}
                  </p>
                </div>

                <div className="rounded-xl bg-[#fcf8f9] p-4">
                  <div className="mb-2 flex items-center gap-2 text-sm text-[#9b858e]">
                    <FiCalendar />
                    تاریخ ثبت
                  </div>
                  <p className="font-medium">
                    {formatDate(selectedOrder.created_at)}
                  </p>
                </div>

                <div className="rounded-xl bg-[#fcf8f9] p-4 sm:col-span-2">
                  <div className="mb-2 flex items-center gap-2 text-sm text-[#9b858e]">
                    <FiMapPin />
                    آدرس گیرنده
                  </div>
                  <p className="text-sm leading-7">
                    {selectedOrder.shipping_address || "-"}
                  </p>
                  <p className="mt-2 text-xs text-[#9b858e]">
                    کد پستی: {selectedOrder.postal_code || "-"}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="mb-3 font-bold">محصولات سفارش</h3>

                <div className="space-y-3">
                  {(selectedOrder.items || []).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-4 rounded-xl border border-[#f0e5e8] p-4"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {item.image ? (
                          <img
                            src={
                              item.image.startsWith("http")
                                ? item.image
                                : `${API}${item.image}`
                            }
                            alt={item.name}
                            className="h-16 w-16 rounded-xl object-cover"
                          />
                        ) : (
                          <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-[#f8edf1]">
                            <FiPackage />
                          </div>
                        )}

                        <div className="min-w-0">
                          <p className="font-medium">{item.name}</p>
                          <p className="mt-1 text-xs text-[#9b858e]">
                            {item.productVariant || ""}
                            {" · "}
                            تعداد: {item.quantity}
                          </p>
                        </div>
                      </div>

                      <p className="shrink-0 text-sm font-semibold">
                        {formatPrice(item.totalPrice)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3 rounded-xl bg-[#fcf8f9] p-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#927e86]">مبلغ محصولات</span>
                  <span>{formatPrice(selectedOrder.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#927e86]">هزینه ارسال</span>
                  <span>{formatPrice(selectedOrder.shipping_cost)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#927e86]">تخفیف</span>
                  <span>{formatPrice(selectedOrder.discount_amount)}</span>
                </div>
                <div className="flex justify-between border-t border-[#eadde0] pt-3 font-bold">
                  <span>مبلغ نهایی</span>
                  <span className="text-[#936b7b]">
                    {formatPrice(selectedOrder.total_amount)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#9b858e]">وضعیت فعلی</p>
                  <p className="mt-1 font-semibold">
                    {statusLabels[selectedOrder.status] ||
                      selectedOrder.status}
                  </p>
                </div>

                {selectedOrder.status !== "cancelled" &&
                  selectedOrder.status !== "delivered" && (
                    <div className="flex flex-wrap gap-2">
                      {selectedOrder.status === "shipped" && (
                        <button
                          disabled={updating}
                          onClick={() =>
                            changeStatus(selectedOrder.id, "delivered")
                          }
                          className="rounded-xl bg-green-600 px-4 py-3 text-sm text-white disabled:opacity-50"
                        >
                          ثبت تحویل سفارش
                        </button>
                      )}

                      <button
                        disabled={updating}
                        onClick={() =>
                          changeStatus(selectedOrder.id, "cancelled")
                        }
                        className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 disabled:opacity-50"
                      >
                        لغو سفارش
                      </button>
                    </div>
                  )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
