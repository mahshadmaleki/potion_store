
import { useCallback, useEffect, useState } from "react";
import {
  FiActivity,
  FiSearch,
  FiRefreshCw,
  FiChevronRight,
  FiChevronLeft,
  FiFilter,
  FiUser,
  FiClock,
  FiGlobe,
  FiCheckCircle,
  FiXCircle,
  FiAlertCircle,
} from "react-icons/fi";

const API = "http://localhost:5000/api";

const formatDate = (value) => {
  if (!value) return "—";

  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Asia/Tehran",
  }).format(new Date(value));
};

const getStatus = (code) => {
  if (code >= 200 && code < 300) {
    return {
      label: "موفق",
      className: "bg-green-100 text-green-700",
      Icon: FiCheckCircle,
    };
  }

  if (code >= 400 && code < 500) {
    return {
      label: "خطای درخواست",
      className: "bg-yellow-100 text-yellow-700",
      Icon: FiAlertCircle,
    };
  }

  if (code >= 500) {
    return {
      label: "خطای سرور",
      className: "bg-red-100 text-red-700",
      Icon: FiXCircle,
    };
  }

  return {
    label: "نامشخص",
    className: "bg-gray-100 text-gray-600",
    Icon: FiAlertCircle,
  };
};

const methodStyles = {
  GET: "bg-blue-100 text-blue-700",
  POST: "bg-green-100 text-green-700",
  PUT: "bg-orange-100 text-orange-700",
  PATCH: "bg-purple-100 text-purple-700",
  DELETE: "bg-red-100 text-red-700",
};

const methodLabels = {
  GET: "دریافت",
  POST: "ثبت",
  PUT: "ویرایش",
  PATCH: "تغییر",
  DELETE: "حذف",
};

export default function AdminActivity() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });

  const [adminId, setAdminId] = useState("");
  const [method, setMethod] = useState("");
  const [statusCode, setStatusCode] = useState("");

  const token = localStorage.getItem("adminToken");

  const loadActivities = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
      });

      if (adminId) params.set("adminId", adminId);
      if (method) params.set("method", method);
      if (statusCode) params.set("statusCode", statusCode);

      const response = await fetch(
        `${API}/admin/activity?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "خطا در دریافت تاریخچه فعالیت‌ها"
        );
      }

      setLogs(data.logs || []);
      setPagination(
        data.pagination || {
          page: 1,
          limit: 20,
          total: 0,
          totalPages: 0,
        }
      );
    } catch (err) {
      setError(err.message || "خطا در ارتباط با سرور");
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [page, adminId, method, statusCode, token]);

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  const changeFilter = (setter, value) => {
    setter(value);
    setPage(1);
  };

  const resetFilters = () => {
    setAdminId("");
    setMethod("");
    setStatusCode("");
    setPage(1);
  };

  return (
    <div dir="rtl" className="space-y-6 text-gray-800">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-purple-100 p-3 text-purple-700">
              <FiActivity size={23} />
            </div>

            <div>
              <h1 className="text-xl font-bold sm:text-2xl">
                تاریخچه فعالیت‌ها
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                بررسی فعالیت‌ها و درخواست‌های مدیران فروشگاه
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={loadActivities}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium transition hover:bg-gray-50 disabled:opacity-50"
        >
          <FiRefreshCw className={loading ? "animate-spin" : ""} />
          بروزرسانی
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">کل فعالیت‌ها</p>
              <p className="mt-2 text-2xl font-bold" dir="ltr">
                {Number(pagination.total || 0).toLocaleString("fa-IR")}
              </p>
            </div>
            <div className="rounded-xl bg-purple-100 p-3 text-purple-700">
              <FiActivity size={22} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">تعداد در این صفحه</p>
              <p className="mt-2 text-2xl font-bold" dir="ltr">
                {logs.length.toLocaleString("fa-IR")}
              </p>
            </div>
            <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
              <FiGlobe size={22} />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex items-center gap-2 font-semibold">
          <FiFilter className="text-purple-600" />
          فیلتر فعالیت‌ها
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-2 block text-sm text-gray-600">
              شناسه مدیر
            </label>
            <input
              type="number"
              min="1"
              value={adminId}
              onChange={(e) =>
                changeFilter(setAdminId, e.target.value)
              }
              placeholder="شناسه مدیر را وارد کنید"
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-sm outline-none transition focus:border-purple-400 focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-600">
              نوع درخواست
            </label>
            <select
              value={method}
              onChange={(e) =>
                changeFilter(setMethod, e.target.value)
              }
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-sm outline-none focus:border-purple-400"
            >
              <option value="">همه درخواست‌ها</option>
              <option value="GET">دریافت اطلاعات</option>
              <option value="POST">ثبت اطلاعات</option>
              <option value="PUT">ویرایش</option>
              <option value="PATCH">تغییر وضعیت</option>
              <option value="DELETE">حذف</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-600">
              وضعیت پاسخ
            </label>
            <select
              value={statusCode}
              onChange={(e) =>
                changeFilter(setStatusCode, e.target.value)
              }
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-sm outline-none focus:border-purple-400"
            >
              <option value="">همه وضعیت‌ها</option>
              <option value="200">200 - موفق</option>
              <option value="201">201 - ایجاد شده</option>
              <option value="400">400 - درخواست نامعتبر</option>
              <option value="401">401 - احراز هویت ناموفق</option>
              <option value="403">403 - عدم دسترسی</option>
              <option value="404">404 - پیدا نشد</option>
              <option value="500">500 - خطای سرور</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={resetFilters}
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm font-medium transition hover:bg-gray-50"
            >
              پاک کردن فیلترها
            </button>
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <span>{error}</span>
          <button
            onClick={loadActivities}
            className="shrink-0 font-semibold underline"
          >
            تلاش مجدد
          </button>
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-100 p-4 sm:px-5">
          <h2 className="font-bold">لیست فعالیت‌ها</h2>
          <span className="text-xs text-gray-500">
            {pagination.total.toLocaleString("fa-IR")} رکورد
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-52 flex-col items-center justify-center gap-3 text-gray-500">
            <FiRefreshCw className="animate-spin text-2xl text-purple-600" />
            <span className="text-sm">در حال دریافت اطلاعات...</span>
          </div>
        ) : logs.length === 0 ? (
          <div className="flex min-h-52 flex-col items-center justify-center gap-3 text-gray-400">
            <FiSearch size={32} />
            <p className="text-sm">فعالیتی برای نمایش وجود ندارد.</p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[850px] text-right text-sm">
                <thead className="bg-gray-50 text-gray-500">
                  <tr>
                    <th className="px-5 py-4 font-medium">مدیر</th>
                    <th className="px-5 py-4 font-medium">عملیات</th>
                    <th className="px-5 py-4 font-medium">مسیر درخواست</th>
                    <th className="px-5 py-4 font-medium">وضعیت</th>
                    <th className="px-5 py-4 font-medium">IP</th>
                    <th className="px-5 py-4 font-medium">زمان</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {logs.map((log) => {
                    const status = getStatus(log.status_code);
                    const StatusIcon = status.Icon;

                    return (
                      <tr
                        key={log.id}
                        className="transition hover:bg-gray-50"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <div className="rounded-lg bg-gray-100 p-2 text-gray-500">
                              <FiUser />
                            </div>
                            <div>
                              <p className="font-semibold">
                                {log.full_name || "مدیر حذف‌شده"}
                              </p>
                              <p className="mt-1 text-xs text-gray-400">
                                {log.username || `شناسه ${log.admin_id || "—"}`}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex flex-col items-start gap-1">
                            <span
                              className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                                methodStyles[log.method] ||
                                "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {methodLabels[log.method] || log.method}
                            </span>
                            <span className="text-xs text-gray-400">
                              {log.method}
                            </span>
                          </div>
                        </td>

                        <td className="max-w-xs px-5 py-4">
                          <p
                            className="truncate font-mono text-xs text-gray-700"
                            dir="ltr"
                            title={log.endpoint}
                          >
                            {log.endpoint}
                          </p>
                          <p className="mt-1 text-xs text-gray-400">
                            {log.action}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${status.className}`}
                          >
                            <StatusIcon size={14} />
                            {log.status_code} - {status.label}
                          </span>
                        </td>

                        <td className="px-5 py-4 font-mono text-xs text-gray-500" dir="ltr">
                          {log.ip_address || "—"}
                        </td>

                        <td className="px-5 py-4 whitespace-nowrap text-xs text-gray-500">
                          <div className="flex items-center gap-1.5">
                            <FiClock />
                            {formatDate(log.created_at)}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="divide-y divide-gray-100 md:hidden">
              {logs.map((log) => {
                const status = getStatus(log.status_code);
                const StatusIcon = status.Icon;

                return (
                  <div key={log.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <div className="rounded-lg bg-purple-50 p-2 text-purple-600">
                          <FiUser />
                        </div>
                        <div>
                          <p className="text-sm font-semibold">
                            {log.full_name || "مدیر حذف‌شده"}
                          </p>
                          <p className="text-xs text-gray-400">
                            {log.username || `شناسه ${log.admin_id || "—"}`}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs ${status.className}`}
                      >
                        <StatusIcon size={13} />
                        {log.status_code}
                      </span>
                    </div>

                    <div className="rounded-xl bg-gray-50 p-3">
                      <p
                        className="break-all text-left font-mono text-xs text-gray-700"
                        dir="ltr"
                      >
                        {log.endpoint}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
                      <span
                        className={`rounded-lg px-2 py-1 font-semibold ${
                          methodStyles[log.method] ||
                          "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {methodLabels[log.method] || log.method}
                      </span>

                      <span className="flex items-center gap-1">
                        <FiClock />
                        {formatDate(log.created_at)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs text-gray-400">
                      <span dir="ltr">
                        IP: {log.ip_address || "—"}
                      </span>
                      <span>{log.action}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* Pagination */}
        {!loading && logs.length > 0 && (
          <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p className="text-xs text-gray-500">
              صفحه {pagination.page.toLocaleString("fa-IR")} از{" "}
              {pagination.totalPages.toLocaleString("fa-IR")}
              {" "} - مجموع{" "}
              {pagination.total.toLocaleString("fa-IR")} فعالیت
            </p>

            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || loading}
                className="flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-xs transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <FiChevronRight />
                قبلی
              </button>

              <span className="rounded-lg bg-purple-50 px-3 py-2 text-xs font-semibold text-purple-700">
                {pagination.page.toLocaleString("fa-IR")}
              </span>

              <button
                onClick={() =>
                  setPage((p) =>
                    Math.min(pagination.totalPages, p + 1)
                  )
                }
                disabled={
                  page >= pagination.totalPages || loading
                }
                className="flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-xs transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                بعدی
                <FiChevronLeft />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
