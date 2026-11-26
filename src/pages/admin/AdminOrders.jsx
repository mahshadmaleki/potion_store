
import { useEffect, useState } from "react";

const API = "http://localhost:5000/api";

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
  refunded: "بازپرداخت شده",
};

const refundLabels = {
  not_required: "نیازی به بازپرداخت نیست",
  pending: "در انتظار بازپرداخت",
  refunded: "بازپرداخت انجام شده",
  failed: "بازپرداخت ناموفق",
};

const refundStyles = {
  not_required: "bg-[#f4f0ed] text-[#82736f]",
  pending: "bg-[#f8f0e5] text-[#9b7950]",
  refunded: "bg-[#edf2eb] text-[#71866d]",
  failed: "bg-[#f7eded] text-[#a87575]",
};

const formatPrice = (price) =>
  `${Number(price || 0).toLocaleString("fa-IR")} تومان`;

const formatDate = (date) =>
  date ? new Date(date).toLocaleString("fa-IR") : "—";

const statusStyles = {
  pending: "bg-[#f8f0e5] text-[#9b7950]",
  processing: "bg-[#f5eaf0] text-[#a66f84]",
  shipped: "bg-[#f1edf5] text-[#857394]",
  delivered: "bg-[#edf2eb] text-[#71866d]",
  cancelled: "bg-[#f7eded] text-[#a87575]",
};

const paymentStyles = {
  unpaid: "bg-[#f8f0e5] text-[#9b7950]",
  paid: "bg-[#edf2eb] text-[#71866d]",
  failed: "bg-[#f7eded] text-[#a87575]",
  refunded: "bg-[#f1edf5] text-[#857394]",
};

const inputClass =
  "w-full rounded-xl border border-[#eae1dc] bg-[#fffdfb] px-4 py-3 text-sm text-[#514345] outline-none transition placeholder:text-[#b4a6a0] focus:border-[#c995a2] focus:ring-2 focus:ring-[#c995a2]/10";

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [sort, setSort] = useState("newest");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [history, setHistory] = useState([]);

  const [newStatus, setNewStatus] = useState("");
  const [note, setNote] = useState("");
  const [updating, setUpdating] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [refundLoading, setRefundLoading] = useState(false);

  const token = localStorage.getItem("adminToken");

  const request = async (url, options = {}) => {
    const response = await fetch(`${API}${url}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "خطا در ارتباط با سرور");
    }

    return data;
  };

  const loadOrders = async (pageNumber = page) => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(pageNumber),
        limit: "10",
        sort,
      });

      if (search.trim()) params.set("search", search.trim());
      if (status) params.set("status", status);
      if (paymentStatus) params.set("paymentStatus", paymentStatus);

      const data = await request(`/admin/orders?${params.toString()}`);

      setOrders(data.orders || []);
      setPagination(data.pagination || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders(page);
  }, [page, status, paymentStatus, sort]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    loadOrders(1);
  };

  const openOrder = async (id) => {
    try {
      setDetailLoading(true);
      setError("");

      const [detailData, historyData] = await Promise.all([
        request(`/admin/orders/${id}`),
        request(`/admin/orders/${id}/history`),
      ]);

      setSelectedOrder(detailData.order);
      setHistory(historyData.history || []);
      setNewStatus(detailData.order.status);
      setNote("");
    } catch (err) {
      setError(err.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const updateStatus = async () => {
    if (!selectedOrder || !newStatus) return;

    try {
      setUpdating(true);

      await request(`/admin/orders/${selectedOrder.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status: newStatus,
          note: note.trim() || null,
        }),
      });

      setNote("");
      await openOrder(selectedOrder.id);
      await loadOrders(page);

      alert("وضعیت سفارش با موفقیت تغییر کرد.");
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdating(false);
    }
  };

  const registerRefund = async () => {
    if (!selectedOrder || refundLoading) return;

    const confirmed = window.confirm(
      `آیا مطمئن هستید که مبلغ ${formatPrice(
        selectedOrder.refund_amount ?? selectedOrder.total_amount
      )} را خارج از سیستم به مشتری بازگردانده‌اید؟\n\nبا تأیید، وضعیت بازپرداخت در سیستم ثبت می‌شود.`
    );

    if (!confirmed) return;

    try {
      setRefundLoading(true);

      await request(`/admin/orders/${selectedOrder.id}/refund`, {
        method: "PATCH",
      });

      await openOrder(selectedOrder.id);
      await loadOrders(page);

      alert("بازپرداخت با موفقیت در سیستم ثبت شد.");
    } catch (err) {
      alert(err.message);
    } finally {
      setRefundLoading(false);
    }
  };

  const canRegisterRefund =
    selectedOrder?.status === "cancelled" &&
    selectedOrder?.payment_status === "paid" &&
    selectedOrder?.refund_status === "pending";

  return (
    <div dir="rtl" className="space-y-7 text-[#514345]">

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-xs font-medium text-[#aa8990]">
            مدیریت فروشگاه / سفارش‌ها
          </p>
          <h1 className="text-2xl font-bold text-[#493b3d]">
            سفارش‌های مشتریان
          </h1>
          <p className="mt-2 text-sm text-[#958581]">
            بررسی و پیگیری سفارش‌های ثبت‌شده در فروشگاه
          </p>
        </div>

        <div className="flex h-12 items-center gap-3 rounded-xl border border-[#eee5e0] bg-white px-4">
          <span className="text-sm text-[#958581]">تعداد سفارش‌ها</span>
          <span className="text-lg font-bold text-[#b87989]">
            {(pagination?.total ?? 0).toLocaleString("fa-IR")}
          </span>
        </div>
      </div>

      <section className="rounded-2xl border border-[#eee5e0] bg-white p-5 shadow-[0_3px_15px_rgba(80,55,55,0.025)]">
        <div className="mb-5">
          <h2 className="text-sm font-bold text-[#594648]">جست‌وجو و فیلتر</h2>
          <p className="mt-1 text-xs text-[#a49590]">
            سفارش موردنظر را پیدا کنید
          </p>
        </div>

        <form onSubmit={handleSearch} className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="شماره سفارش، نام یا موبایل"
            className={inputClass}
          />

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className={inputClass}
          >
            <option value="">همه وضعیت‌های سفارش</option>
            {Object.entries(statusLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>

          <select
            value={paymentStatus}
            onChange={(e) => {
              setPaymentStatus(e.target.value);
              setPage(1);
            }}
            className={inputClass}
          >
            <option value="">همه وضعیت‌های پرداخت</option>
            {Object.entries(paymentLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className={inputClass}
          >
            <option value="newest">جدیدترین سفارش‌ها</option>
            <option value="oldest">قدیمی‌ترین سفارش‌ها</option>
            <option value="amount_high">بیشترین مبلغ</option>
            <option value="amount_low">کمترین مبلغ</option>
          </select>

          <button
            type="submit"
            className="rounded-xl bg-[#b87989] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#a96779] md:col-span-2 xl:col-span-4"
          >
            جست‌وجوی سفارش
          </button>
        </form>
      </section>

      {error && (
        <div className="rounded-xl border border-[#ead6d6] bg-[#fbf3f2] p-4 text-sm text-[#a87575]">
          {error}
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-[#eee5e0] bg-white shadow-[0_3px_15px_rgba(80,55,55,0.025)]">
        <div className="flex items-center justify-between border-b border-[#f0eae6] px-5 py-5">
          <div>
            <h2 className="text-sm font-bold text-[#594648]">فهرست سفارش‌ها</h2>
            <p className="mt-1 text-xs text-[#a49590]">
              اطلاعات سفارش‌های ثبت‌شده
            </p>
          </div>
          <span className="rounded-lg bg-[#faf3f2] px-3 py-2 text-xs font-semibold text-[#a66f7d]">
            {orders.length.toLocaleString("fa-IR")} سفارش در این صفحه
          </span>
        </div>

        {loading ? (
          <div className="p-14 text-center text-sm text-[#a49590]">
            در حال دریافت سفارش‌ها...
          </div>
        ) : orders.length === 0 ? (
          <div className="p-14 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#faf3f2] text-2xl text-[#b87989]">
              ♡
            </div>
            <p className="text-sm font-semibold text-[#655456]">
              سفارشی پیدا نشد
            </p>
            <p className="mt-2 text-xs text-[#a49590]">
              فیلترها یا عبارت جست‌وجو را تغییر دهید
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-right text-sm">
              <thead className="bg-[#fbf8f6] text-xs font-semibold text-[#8c7b77]">
                <tr>
                  <th className="px-5 py-4">شماره سفارش</th>
                  <th className="px-5 py-4">مشتری</th>
                  <th className="px-5 py-4">مبلغ نهایی</th>
                  <th className="px-5 py-4">وضعیت سفارش</th>
                  <th className="px-5 py-4">پرداخت</th>
                  <th className="px-5 py-4">تاریخ ثبت</th>
                  <th className="px-5 py-4">جزئیات</th>
                </tr>
              </thead>

              <tbody>
                {orders.map((order) => (
                  <tr
                    key={order.id}
                    className="border-t border-[#f1ebe7] transition hover:bg-[#fdfaf9]"
                  >
                    <td className="px-5 py-4 font-semibold text-[#70575c]">
                      {order.order_number}
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium text-[#59494a]">
                        {[order.first_name, order.last_name]
                          .filter(Boolean)
                          .join(" ") || order.recipient_name || "—"}
                      </p>
                      <p className="mt-1 text-xs text-[#a49590]" dir="ltr">
                        {order.phone || order.recipient_phone || "—"}
                      </p>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-[#59494a]">
                      {formatPrice(order.total_amount)}
                    </td>

                    <td className="px-5 py-4">
                      <span className={`inline-flex rounded-lg px-3 py-1.5 text-xs font-medium ${statusStyles[order.status] || "bg-[#f4f0ed] text-[#82736f]"}`}>
                        {statusLabels[order.status] || order.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span className={`inline-flex rounded-lg px-3 py-1.5 text-xs font-medium ${paymentStyles[order.payment_status] || "bg-[#f4f0ed] text-[#82736f]"}`}>
                        {paymentLabels[order.payment_status] || order.payment_status}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-xs text-[#958581]">
                      {formatDate(order.created_at)}
                    </td>

                    <td className="px-5 py-4">
                      <button
                        onClick={() => openOrder(order.id)}
                        className="rounded-lg border border-[#ead9dc] px-3 py-2 text-xs font-semibold text-[#a66f7d] transition hover:bg-[#faf1f2]"
                      >
                        مشاهده سفارش
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination && pagination.totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-4 border-t border-[#f0eae6] p-4">
            <button
              disabled={!pagination.hasPreviousPage}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-xl border border-[#eadfda] px-4 py-2 text-xs font-medium text-[#796866] transition hover:bg-[#faf5f2] disabled:opacity-40"
            >
              قبلی
            </button>

            <span className="text-xs text-[#958581]">
              صفحه {pagination.page.toLocaleString("fa-IR")} از {pagination.totalPages.toLocaleString("fa-IR")}
            </span>

            <button
              disabled={!pagination.hasNextPage}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-xl border border-[#eadfda] px-4 py-2 text-xs font-medium text-[#796866] transition hover:bg-[#faf5f2] disabled:opacity-40"
            >
              بعدی
            </button>
          </div>
        )}
      </section>

      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#302426]/45 p-3 backdrop-blur-[2px]"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-[22px] border border-[#eee5e0] bg-[#fffdfb] p-5 shadow-2xl sm:p-7"
          >
            <div className="flex items-center justify-between border-b border-[#eee5e0] pb-5">
              <div>
                <p className="mb-2 text-xs text-[#a58c89]">اطلاعات و پیگیری</p>
                <h2 className="text-lg font-bold text-[#493b3d]">
                  جزئیات سفارش
                </h2>
                <p className="mt-1 text-xs text-[#a49590]">
                  {selectedOrder.order_number}
                </p>
              </div>

              <button
                onClick={() => setSelectedOrder(null)}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f6efec] text-lg text-[#806e6b] transition hover:bg-[#eee3df]"
              >
                ×
              </button>
            </div>

            {detailLoading ? (
              <div className="p-10 text-center text-sm text-[#958581]">
                در حال دریافت اطلاعات...
              </div>
            ) : (
              <>
                <section className="mt-5 rounded-2xl border border-[#eee5e0] bg-white p-4">
                  <h3 className="mb-4 text-sm font-bold text-[#594648]">
                    اطلاعات گیرنده
                  </h3>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-[#a49590]">نام گیرنده</p>
                      <p className="mt-1 text-sm font-semibold text-[#59494a]">
                        {selectedOrder.recipient_name || "—"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-[#a49590]">شماره تماس</p>
                      <p className="mt-1 text-sm font-semibold text-[#59494a]" dir="ltr">
                        {selectedOrder.recipient_phone || "—"}
                      </p>
                    </div>

                    <div className="sm:col-span-2">
                      <p className="text-xs text-[#a49590]">آدرس ارسال</p>
                      <p className="mt-1 text-sm leading-7 text-[#59494a]">
                        {selectedOrder.shipping_address || "—"}
                      </p>
                      <p className="mt-2 text-xs text-[#958581]">
                        کد پستی: {selectedOrder.postal_code || "—"}
                      </p>
                    </div>
                  </div>
                </section>

                <section className="mt-6">
                  <h3 className="mb-3 text-sm font-bold text-[#594648]">
                    محصولات سفارش
                  </h3>

                  <div className="space-y-3">
                    {(selectedOrder.items || []).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 rounded-xl border border-[#eee5e0] bg-white p-3"
                      >
                        {item.image && (
                          <img
                            src={
                              item.image.startsWith("http")
                                ? item.image
                                : `http://localhost:5000${item.image}`
                            }
                            alt={item.name}
                            className="h-16 w-16 rounded-xl border border-[#eee5e0] object-cover"
                          />
                        )}

                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[#59494a]">
                            {item.name}
                          </p>
                          <p className="mt-1 text-xs text-[#958581]">
                            {item.productVariant || "—"}
                          </p>
                          <p className="mt-1 text-xs text-[#958581]">
                            تعداد: {Number(item.quantity).toLocaleString("fa-IR")}
                          </p>
                        </div>

                        <div className="whitespace-nowrap text-left text-sm font-semibold text-[#70575c]">
                          {formatPrice(item.totalPrice)}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="mt-5 space-y-3 rounded-2xl border border-[#eee5e0] bg-[#faf7f4] p-4 text-sm">
                  <div className="flex justify-between text-[#806f6b]">
                    <span>جمع محصولات</span>
                    <span>{formatPrice(selectedOrder.subtotal)}</span>
                  </div>

                  <div className="flex justify-between text-[#806f6b]">
                    <span>هزینه ارسال</span>
                    <span>{formatPrice(selectedOrder.shipping_cost)}</span>
                  </div>

                  <div className="flex justify-between text-[#806f6b]">
                    <span>تخفیف</span>
                    <span>{formatPrice(selectedOrder.discount_amount)}</span>
                  </div>

                  <div className="flex justify-between border-t border-[#e9ded8] pt-3 font-bold text-[#a66f7d]">
                    <span>مبلغ نهایی</span>
                    <span>{formatPrice(selectedOrder.total_amount)}</span>
                  </div>
                </section>

                <section className="mt-6 rounded-2xl border border-[#eee5e0] bg-white p-4">
                  <h3 className="mb-4 text-sm font-bold text-[#594648]">
                    وضعیت پرداخت و بازپرداخت
                  </h3>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-[#a49590]">وضعیت پرداخت</p>
                      <span className={`mt-2 inline-flex rounded-lg px-3 py-1.5 text-xs font-medium ${paymentStyles[selectedOrder.payment_status] || "bg-[#f4f0ed] text-[#82736f]"}`}>
                        {paymentLabels[selectedOrder.payment_status] || selectedOrder.payment_status || "—"}
                      </span>
                    </div>

                    <div>
                      <p className="text-xs text-[#a49590]">وضعیت بازپرداخت</p>
                      <span className={`mt-2 inline-flex rounded-lg px-3 py-1.5 text-xs font-medium ${refundStyles[selectedOrder.refund_status] || "bg-[#f4f0ed] text-[#82736f]"}`}>
                        {refundLabels[selectedOrder.refund_status] || selectedOrder.refund_status || "ثبت نشده"}
                      </span>
                    </div>

                    <div>
                      <p className="text-xs text-[#a49590]">مبلغ بازپرداخت</p>
                      <p className="mt-1 text-sm font-semibold text-[#59494a]">
                        {selectedOrder.refund_amount != null
                          ? formatPrice(selectedOrder.refund_amount)
                          : "—"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-[#a49590]">تاریخ بازپرداخت</p>
                      <p className="mt-1 text-sm font-semibold text-[#59494a]">
                        {formatDate(selectedOrder.refunded_at)}
                      </p>
                    </div>
                  </div>

                  {canRegisterRefund && (
                    <div className="mt-5 rounded-xl border border-[#eadfd4] bg-[#fcf8f2] p-4">
                      <p className="text-sm font-semibold text-[#806747]">
                        بازپرداخت این سفارش در انتظار انجام است.
                      </p>
                      <p className="mt-2 text-xs leading-6 text-[#958574]">
                        ابتدا مبلغ را خارج از سایت به مشتری برگردانید؛ سپس دکمه زیر را بزنید تا بازپرداخت در سیستم ثبت شود.
                      </p>

                      <button
                        onClick={registerRefund}
                        disabled={refundLoading}
                        className="mt-4 w-full rounded-xl bg-[#71866d] py-3 text-sm font-semibold text-white transition hover:bg-[#5f755b] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {refundLoading
                          ? "در حال ثبت بازپرداخت..."
                          : "ثبت انجام بازپرداخت"}
                      </button>
                    </div>
                  )}
                </section>

                <section className="mt-6 rounded-2xl border border-[#eee5e0] bg-white p-4">
                  <h3 className="mb-4 text-sm font-bold text-[#594648]">
                    تغییر وضعیت سفارش
                  </h3>

                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className={inputClass}
                  >
                    {Object.entries(statusLabels).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>

                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    maxLength={1000}
                    rows={3}
                    placeholder="یادداشت مدیر (اختیاری)"
                    className={`${inputClass} mt-3 resize-y`}
                  />

                  <button
                    onClick={updateStatus}
                    disabled={updating || newStatus === selectedOrder.status}
                    className="mt-3 w-full rounded-xl bg-[#b87989] py-3 text-sm font-semibold text-white transition hover:bg-[#a96779] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {updating ? "در حال ثبت..." : "ثبت وضعیت جدید"}
                  </button>
                </section>

                <section className="mt-6">
                  <h3 className="mb-4 text-sm font-bold text-[#594648]">
                    تاریخچه سفارش
                  </h3>

                  {history.length === 0 ? (
                    <p className="rounded-xl bg-[#faf7f4] p-4 text-xs text-[#a49590]">
                      سابقه‌ای ثبت نشده است.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {history.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-xl border border-[#eee5e0] bg-white p-4"
                        >
                          <p className="text-sm font-semibold text-[#70575c]">
                            {item.old_status
                              ? `${statusLabels[item.old_status] || item.old_status} ← `
                              : ""}
                            {statusLabels[item.new_status] || item.new_status}
                          </p>

                          {item.note && (
                            <p className="mt-2 text-sm leading-6 text-[#806f6b]">
                              {item.note}
                            </p>
                          )}

                          <p className="mt-2 text-xs text-[#a49590]">
                            {formatDate(item.created_at)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
