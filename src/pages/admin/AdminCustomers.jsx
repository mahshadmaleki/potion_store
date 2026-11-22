
import { useEffect, useState } from "react";

const API = "http://localhost:5000/api";

const statusLabels = {
  pending: "در انتظار بررسی",
  processing: "در حال آماده‌سازی",
  shipped: "ارسال شده",
  delivered: "تحویل شده",
  cancelled: "لغو شده",
};

const formatPrice = (price) =>
  `${Number(price || 0).toLocaleString("fa-IR")} تومان`;

const formatDate = (date) =>
  date ? new Date(date).toLocaleDateString("fa-IR") : "—";

const inputClass =
  "w-full rounded-xl border border-[#eae1dc] bg-[#fffdfb] px-4 py-3 text-sm text-[#514345] outline-none transition placeholder:text-[#b4a6a0] focus:border-[#c995a2] focus:ring-2 focus:ring-[#c995a2]/10";

export default function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [orderFilter, setOrderFilter] = useState("all");
  const [sort, setSort] = useState("newest");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);

  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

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

  const loadCustomers = async (pageNumber = page, searchValue = search) => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(pageNumber),
        limit: "10",
        sort,
        status,
        orderFilter,
      });

      if (searchValue.trim()) {
        params.set("search", searchValue.trim());
      }

      const data = await request(
        `/admin/customers?${params.toString()}`
      );

      setCustomers(data.customers || []);
      setPagination(data.pagination || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers(page);
  }, [page, status, orderFilter, sort]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    loadCustomers(1, search);
  };

  const openCustomer = async (id) => {
    try {
      setDetailLoading(true);
      setError("");

      const data = await request(`/admin/customers/${id}`);

      setSelectedCustomer({
        customer: data.customer,
        addresses: data.addresses || [],
        orders: data.orders || [],
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const toggleCustomerStatus = async (customer) => {
    const nextStatus = !customer.is_active;

    const confirmed = window.confirm(
      nextStatus
        ? "حساب این مشتری فعال شود؟"
        : "حساب این مشتری غیرفعال شود؟"
    );

    if (!confirmed) return;

    try {
      setUpdatingId(customer.id);

      await request(`/admin/customers/${customer.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          isActive: nextStatus,
        }),
      });

      setCustomers((previous) =>
        previous.map((item) =>
          item.id === customer.id
            ? { ...item, is_active: nextStatus }
            : item
        )
      );

      if (selectedCustomer?.customer?.id === customer.id) {
        setSelectedCustomer((previous) => ({
          ...previous,
          customer: {
            ...previous.customer,
            is_active: nextStatus,
          },
        }));
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const customer = selectedCustomer?.customer;

  return (
    <div dir="rtl" className="space-y-7 text-[#514345]">

      <div>
        <p className="mb-2 text-xs font-medium text-[#aa8990]">
          مدیریت فروشگاه / مشتریان
        </p>

        <h1 className="text-2xl font-bold text-[#493b3d]">
          مدیریت مشتریان
        </h1>

        <p className="mt-2 text-sm text-[#958581]">
          مشاهده اطلاعات، سوابق خرید و مدیریت حساب مشتریان
        </p>
      </div>

      <section className="rounded-2xl border border-[#eee5e0] bg-white p-5 shadow-[0_3px_15px_rgba(80,55,55,0.025)]">
        <div className="mb-5">
          <h2 className="text-sm font-bold text-[#594648]">
            جست‌وجو و فیلتر مشتریان
          </h2>
          <p className="mt-1 text-xs text-[#a49590]">
            مشتری موردنظر را پیدا کنید
          </p>
        </div>

        <form
          onSubmit={handleSearch}
          className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4"
        >
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="نام یا شماره موبایل مشتری"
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
            <option value="all">همه مشتریان</option>
            <option value="active">مشتریان فعال</option>
            <option value="inactive">مشتریان غیرفعال</option>
          </select>

          <select
            value={orderFilter}
            onChange={(e) => {
              setOrderFilter(e.target.value);
              setPage(1);
            }}
            className={inputClass}
          >
            <option value="all">همه مشتریان</option>
            <option value="with_orders">دارای سفارش</option>
            <option value="without_orders">بدون سفارش</option>
          </select>

          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className={inputClass}
          >
            <option value="newest">جدیدترین اعضا</option>
            <option value="oldest">قدیمی‌ترین اعضا</option>
            <option value="highest_spending">بیشترین میزان خرید</option>
          </select>

          <button
            type="submit"
            className="rounded-xl bg-[#b87989] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#a96779] md:col-span-2 xl:col-span-4"
          >
            جست‌وجوی مشتری
          </button>
        </form>
      </section>

      {error && (
        <div className="rounded-xl border border-[#ead6d6] bg-[#fbf3f2] p-4 text-sm text-[#a87575]">
          {error}
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-[#eee5e0] bg-white shadow-[0_3px_15px_rgba(80,55,55,0.025)]">

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0eae6] px-5 py-5">
          <div>
            <h2 className="text-sm font-bold text-[#594648]">
              فهرست مشتریان
            </h2>
            <p className="mt-1 text-xs text-[#a49590]">
              اطلاعات حساب و سوابق خرید
            </p>
          </div>

          <span className="rounded-lg bg-[#faf3f2] px-3 py-2 text-xs font-semibold text-[#a66f7d]">
            {(pagination?.total ?? 0).toLocaleString("fa-IR")} مشتری
          </span>
        </div>

        {loading ? (
          <div className="p-14 text-center text-sm text-[#a49590]">
            در حال دریافت اطلاعات مشتریان...
          </div>
        ) : customers.length === 0 ? (
          <div className="p-14 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#faf3f2] text-2xl text-[#b87989]">
              ♡
            </div>

            <p className="text-sm font-semibold text-[#655456]">
              مشتری‌ای پیدا نشد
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
                  <th className="px-5 py-4">نام مشتری</th>
                  <th className="px-5 py-4">شماره موبایل</th>
                  <th className="px-5 py-4">تعداد سفارش</th>
                  <th className="px-5 py-4">خرید پرداخت‌شده</th>
                  <th className="px-5 py-4">مجموع خرید</th>
                  <th className="px-5 py-4">تاریخ عضویت</th>
                  <th className="px-5 py-4">وضعیت حساب</th>
                  <th className="px-5 py-4">عملیات</th>
                </tr>
              </thead>

              <tbody>
                {customers.map((item) => (
                  <tr
                    key={item.id}
                    className="border-t border-[#f1ebe7] transition hover:bg-[#fdfaf9]"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#59494a]">
                        {[item.first_name, item.last_name]
                          .filter(Boolean)
                          .join(" ") || "بدون نام"}
                      </p>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-[#806f6b]" dir="ltr">
                      {item.phone || "—"}
                    </td>

                    <td className="px-5 py-4 text-[#59494a]">
                      {Number(item.total_orders || 0).toLocaleString("fa-IR")}
                    </td>

                    <td className="px-5 py-4 text-[#59494a]">
                      {Number(item.paid_orders || 0).toLocaleString("fa-IR")}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-[#70575c]">
                      {formatPrice(item.total_spent)}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-xs text-[#958581]">
                      {formatDate(item.registered_at)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-lg px-3 py-1.5 text-xs font-medium ${
                          item.is_active
                            ? "bg-[#edf2eb] text-[#71866d]"
                            : "bg-[#f7eded] text-[#a87575]"
                        }`}
                      >
                        {item.is_active ? "فعال" : "غیرفعال"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openCustomer(item.id)}
                          className="rounded-lg border border-[#ead9dc] px-3 py-2 text-xs font-semibold text-[#a66f7d] transition hover:bg-[#faf1f2]"
                        >
                          جزئیات
                        </button>

                        <button
                          disabled={updatingId === item.id}
                          onClick={() => toggleCustomerStatus(item)}
                          className="rounded-lg border border-[#eee5e0] px-3 py-2 text-xs font-medium text-[#806f6b] transition hover:bg-[#faf7f4] disabled:opacity-40"
                        >
                          {updatingId === item.id
                            ? "..."
                            : item.is_active
                              ? "غیرفعال‌سازی"
                              : "فعال‌سازی"}
                        </button>
                      </div>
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
              صفحه {pagination.page.toLocaleString("fa-IR")} از{" "}
              {pagination.totalPages.toLocaleString("fa-IR")}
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

      {selectedCustomer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#302426]/45 p-3 backdrop-blur-[2px]"
          onClick={() => setSelectedCustomer(null)}
        >
          <div
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-[22px] border border-[#eee5e0] bg-[#fffdfb] p-5 shadow-2xl sm:p-7"
          >
            <div className="flex items-center justify-between border-b border-[#eee5e0] pb-5">
              <div>
                <p className="mb-2 text-xs text-[#a58c89]">
                  اطلاعات حساب مشتری
                </p>
                <h2 className="text-lg font-bold text-[#493b3d]">
                  جزئیات مشتری
                </h2>
              </div>

              <button
                onClick={() => setSelectedCustomer(null)}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f6efec] text-lg text-[#806e6b] transition hover:bg-[#eee3df]"
              >
                ×
              </button>
            </div>

            {detailLoading ? (
              <div className="p-12 text-center text-sm text-[#958581]">
                در حال دریافت اطلاعات...
              </div>
            ) : customer && (
              <>
                <section className="mt-5 rounded-2xl border border-[#eee5e0] bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-[#594648]">
                        {[customer.first_name, customer.last_name]
                          .filter(Boolean)
                          .join(" ") || "بدون نام"}
                      </h3>
                      <p className="mt-2 text-sm text-[#958581]" dir="ltr">
                        {customer.phone || "—"}
                      </p>
                    </div>

                    <span className={`rounded-lg px-3 py-2 text-xs font-medium ${
                      customer.is_active
                        ? "bg-[#edf2eb] text-[#71866d]"
                        : "bg-[#f7eded] text-[#a87575]"
                    }`}>
                      {customer.is_active ? "حساب فعال" : "حساب غیرفعال"}
                    </span>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      ["تعداد سفارش", customer.total_orders],
                      ["سفارش پرداخت‌شده", customer.paid_orders],
                      ["مجموع خرید", formatPrice(customer.total_spent)],
                      ["تاریخ عضویت", formatDate(customer.registered_at)],
                    ].map(([label, value]) => (
                      <div key={label} className="rounded-xl bg-[#faf7f4] p-3">
                        <p className="text-[11px] text-[#a49590]">{label}</p>
                        <p className="mt-2 text-sm font-bold text-[#70575c]">
                          {value ?? "—"}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="mt-6">
                  <h3 className="mb-3 text-sm font-bold text-[#594648]">
                    آدرس‌های مشتری
                  </h3>

                  {(selectedCustomer.addresses || []).length === 0 ? (
                    <p className="rounded-xl bg-[#faf7f4] p-4 text-xs text-[#a49590]">
                      آدرسی ثبت نشده است.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {selectedCustomer.addresses.map((address) => (
                        <div
                          key={address.id}
                          className="rounded-xl border border-[#eee5e0] bg-white p-4"
                        >
                          <p className="text-sm font-semibold text-[#59494a]">
                            {address.province || ""} {address.city || ""}
                          </p>
                          <p className="mt-2 text-sm leading-7 text-[#806f6b]">
                            {address.full_address || "—"}
                          </p>
                          <p className="mt-2 text-xs text-[#a49590]">
                            کد پستی: {address.postal_code || "—"}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="mt-6">
                  <h3 className="mb-3 text-sm font-bold text-[#594648]">
                    سفارش‌های مشتری
                  </h3>

                  {(selectedCustomer.orders || []).length === 0 ? (
                    <p className="rounded-xl bg-[#faf7f4] p-4 text-xs text-[#a49590]">
                      این مشتری هنوز سفارشی ثبت نکرده است.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {selectedCustomer.orders.map((order) => (
                        <div
                          key={order.id}
                          className="rounded-xl border border-[#eee5e0] bg-white p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-[#70575c]">
                                {order.order_number || `سفارش ${order.id}`}
                              </p>
                              <p className="mt-1 text-xs text-[#a49590]">
                                {formatDate(order.created_at)}
                              </p>
                            </div>

                            <span className="rounded-lg bg-[#faf3f2] px-3 py-1.5 text-xs font-medium text-[#a66f7d]">
                              {statusLabels[order.status] || order.status || "—"}
                            </span>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#f1ebe7] pt-3">
                            <span className="text-xs text-[#958581]">
                              وضعیت پرداخت: {order.payment_status || "—"}
                            </span>
                            <span className="text-sm font-bold text-[#70575c]">
                              {formatPrice(order.total_amount)}
                            </span>
                          </div>

                          {Array.isArray(order.items) && order.items.length > 0 && (
                            <div className="mt-3 space-y-2 border-t border-[#f1ebe7] pt-3">
                              {order.items.map((item, index) => (
                                <div
                                  key={item.id || index}
                                  className="flex justify-between gap-3 text-xs text-[#806f6b]"
                                >
                                  <span>{item.name || "محصول"}</span>
                                  <span>
                                    تعداد: {Number(item.quantity || 0).toLocaleString("fa-IR")}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="mt-6 rounded-2xl border border-[#eee5e0] bg-white p-4">
                  <h3 className="mb-3 text-sm font-bold text-[#594648]">
                    مدیریت حساب مشتری
                  </h3>

                  <button
                    disabled={updatingId === customer.id}
                    onClick={() => toggleCustomerStatus(customer)}
                    className="w-full rounded-xl border border-[#ead9dc] py-3 text-sm font-semibold text-[#a66f7d] transition hover:bg-[#faf1f2] disabled:opacity-40"
                  >
                    {updatingId === customer.id
                      ? "در حال ثبت..."
                      : customer.is_active
                        ? "غیرفعال کردن حساب مشتری"
                        : "فعال کردن حساب مشتری"}
                  </button>
                </section>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
