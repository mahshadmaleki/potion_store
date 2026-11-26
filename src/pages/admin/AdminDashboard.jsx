
import { useEffect, useState } from "react";
import {
  NavLink,
  Routes,
  Route,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";

import AdminProducts from "./AdminProducts";
import AdminCategories from "./AdminCategories";
import AdminSubcategories from "./AdminSubcategories";
import AdminInventory from "./AdminInventory";
import AdminProfile from "./AdminProfile";
import AdminManagers from "./AdminManagers";
import AdminOrders from "./AdminOrders";
import AdminCustomers from "./AdminCustomers";
import AdminAbout from "./AdminAbout";
import AdminContact from "./AdminContact";
import AdminFAQ from "./AdminFAQ";
import AdminShipping from "./AdminShipping";
import AdminBanners from "./AdminBanners";
import AdminCollections from "./AdminCollections";
import AdminDiscounts from "./AdminDiscounts";
import AdminSiteContent from "./AdminSiteContent";
import AdminActivity from "./AdminActivity";

const API = "http://localhost:5000/api";

const menuGroups = [
  {
    title: "نمای کلی",
    icon: "▦",
    items: [{ title: "داشبورد", path: "/admin", icon: "⌂" }],
  },
  {
    title: "مدیریت فروشگاه",
    icon: "◇",
    items: [
      { title: "محصولات", path: "/admin/products", icon: "◇" },
      { title: "دسته‌بندی‌ها", path: "/admin/categories", icon: "▤" },
      { title: "زیردسته‌ها", path: "/admin/subcategories", icon: "▧" },
      { title: "مدیریت موجودی", path: "/admin/inventory", icon: "◫" },
    ],
  },
  {
    title: "سفارش و مشتریان",
    icon: "▣",
    items: [
      { title: "سفارش‌ها", path: "/admin/orders", icon: "▣" },
      { title: "مشتریان", path: "/admin/customers", icon: "♙" },
    ],
  },
  {
    title: "محتوای سایت",
    icon: "▧",
    items: [
      { title: "درباره ما", path: "/admin/pages/about", icon: "▤" },
      { title: "تماس با ما", path: "/admin/pages/contact", icon: "✉" },
      { title: "سؤالات متداول", path: "/admin/pages/faq", icon: "?" },
      { title: "ارسال سفارش ها", path: "/admin/pages/shipping", icon: "◇" },
      { title: "بنرهای صفحه اصلی", path: "/admin/homepage/banners", icon: "◇" },
      { title: "کالکشن‌ها", path: "/admin/homepage/collections", icon: "◇" },
      { title: "مدیریت محتوای سایت", path: "/admin/site-content", icon: "▧" },
    ],
  },
  {
    title: "بازاریابی و نظرات",
    icon: "♡",
    items: [
      { title: "تخفیف‌ها", path: "/admin/discounts", icon: "%" },
      { title: "نظرات مشتریان", path: "/admin/reviews", icon: "♡" },
    ],
  },
  {
    title: "مدیریت و تنظیمات",
    icon: "⚙",
    items: [
      { title: "حساب شخصی", path: "/admin/profile", icon: "♙" },
      { title: "تنظیمات فروشگاه", path: "/admin/settings", icon: "⚙" },
      { title: "مدیران و دسترسی‌ها", path: "/admin/admins", icon: "♙" },
      { title: "تاریخچه فعالیت‌ها", path: "/admin/activity", icon: "◷" },
    ],
  },
];

const allPages = menuGroups.flatMap((group) => group.items);

const orderStatusLabels = {
  pending: "در انتظار بررسی",
  processing: "در حال آماده‌سازی",
  shipped: "ارسال شده",
  delivered: "تحویل شده",
  cancelled: "لغو شده",
};

const orderStatusStyles = {
  pending: "bg-[#f8f0e5] text-[#9b7950]",
  processing: "bg-[#f5eaf0] text-[#a66f84]",
  shipped: "bg-[#f1edf5] text-[#857394]",
  delivered: "bg-[#edf2eb] text-[#71866d]",
  cancelled: "bg-[#f7eded] text-[#a87575]",
};

const formatNumber = (value) =>
  new Intl.NumberFormat("fa-IR").format(Number(value || 0));

const formatPrice = (price) =>
  `${formatNumber(price)} تومان`;

const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return new Intl.DateTimeFormat("fa-IR", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsedDate);
};

const formatChartDate = (date) => {
  if (!date) return "";

  const value = String(date);

  const normalizedDate = /^\d{4}-\d{2}$/.test(value)
    ? `${value}-01`
    : value;

  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(normalizedDate)
    ? new Date(`${normalizedDate}T12:00:00`)
    : new Date(normalizedDate);

  if (Number.isNaN(parsed.getTime())) return value;

  return new Intl.DateTimeFormat("fa-IR", {
    timeZone: "Asia/Tehran",
    month: "short",
    day: "numeric",
  }).format(parsed);
};

const formatAxisSales = (value) => {
  const number = Number(value || 0);

  if (number >= 1000000000) {
    return `${formatNumber(number / 1000000000)} میلیارد`;
  }

  if (number >= 1000000) {
    return `${formatNumber(number / 1000000)} میلیون`;
  }

  if (number >= 1000) {
    return `${formatNumber(number / 1000)} هزار`;
  }

  return formatNumber(number);
};

const rangeOptions = [
  { label: "امروز", value: "today" },
  { label: "۷ روز", value: "7d" },
  { label: "۳۰ روز", value: "30d" },
  { label: "۳ ماه", value: "3m" },
  { label: "۶ ماه", value: "6m" },
  { label: "یک سال", value: "1y" },
];

// ========================================
// نمودار تحلیلی با Recharts
// ========================================

function AnalyticsChart({ data, metric }) {
  const isSales = metric === "sales";

  const chartData = data.map((item, index) => {
    const rawDate = item.date ?? item.label ?? "";

    return {
      date: rawDate,
      label: formatChartDate(rawDate),
      sales: Number(
        item.sales ??
          item.totalSales ??
          item.total_sales ??
          0
      ),
      orders: Number(
        item.orders ??
          item.totalOrders ??
          item.total_orders ??
          0
      ),
      index,
    };
  });

  const valueKey = isSales ? "sales" : "orders";

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload || !payload.length) return null;

    const item = payload[0].payload;

    return (
      <div
        dir="rtl"
        className="rounded-xl border border-[#eee1e2] bg-white px-4 py-3 shadow-lg"
      >
        <p className="mb-2 text-xs font-semibold text-[#71615e]">
          {item.label}
        </p>

        <p className="text-sm font-bold text-[#b87989]">
          {isSales
            ? formatPrice(item.sales)
            : `${formatNumber(item.orders)} سفارش`}
        </p>
      </div>
    );
  };

  if (!chartData.length) {
    return (
      <div className="flex h-[320px] items-center justify-center text-sm text-[#958581]">
        اطلاعاتی برای نمایش نمودار وجود ندارد.
      </div>
    );
  }

  return (
    <div className="w-full" dir="ltr">
      <ResponsiveContainer width="100%" height={350}>
        <LineChart
          data={chartData}
          margin={{
            top: 15,
            right: 25,
            left: 15,
            bottom: 35,
          }}
        >
          <CartesianGrid
            stroke="#eee7e4"
            strokeDasharray="4 5"
            vertical={false}
          />

          <XAxis
            dataKey="label"
            axisLine={{ stroke: "#e9dfdc" }}
            tickLine={false}
            tick={{ fill: "#897a76", fontSize: 11 }}
            interval="preserveStartEnd"
            minTickGap={12}
            angle={-35}
            textAnchor="end"
            height={65}
          />

          <YAxis
            orientation="right"
            axisLine={false}
            tickLine={false}
            width={85}
            tick={{ fill: "#897a76", fontSize: 11 }}
            tickFormatter={(value) =>
              isSales
                ? formatAxisSales(value)
                : formatNumber(value)
            }
            domain={[0, "auto"]}
            allowDecimals={false}
          />

          <Tooltip content={<CustomTooltip />} />

          <Legend
            verticalAlign="top"
            align="center"
            height={35}
            formatter={() => (
              <span className="text-xs text-[#71615e]">
                {isSales ? "مبلغ فروش (تومان)" : "تعداد سفارش‌ها"}
              </span>
            )}
          />

          <Line
            type="monotone"
            dataKey={valueKey}
            name={isSales ? "فروش" : "سفارش‌ها"}
            stroke={isSales ? "#b87989" : "#9180a9"}
            strokeWidth={3}
            dot={{
              r: chartData.length > 20 ? 2 : 4,
              fill: isSales ? "#b87989" : "#9180a9",
              stroke: "#ffffff",
              strokeWidth: 2,
            }}
            activeDot={{
              r: 7,
              stroke: "#ffffff",
              strokeWidth: 3,
            }}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

// ========================================
// صفحه اصلی داشبورد
// ========================================

function DashboardHome() {
  const navigate = useNavigate();

  const [todaySales, setTodaySales] = useState(null);
  const [newOrders, setNewOrders] = useState(null);
  const [totalProducts, setTotalProducts] = useState(null);
  const [outOfStockProducts, setOutOfStockProducts] = useState(null);
  const [outOfStockVariants, setOutOfStockVariants] = useState(null);

  const [latestOrders, setLatestOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");

  const [analyticsRange, setAnalyticsRange] = useState("7d");
  const [analyticsData, setAnalyticsData] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState("");
  const [analyticsRetry, setAnalyticsRetry] = useState(0);

  useEffect(() => {
    const token = localStorage.getItem("adminToken");

    if (!token) {
      console.error("توکن مدیر پیدا نشد.");
      setOrdersLoading(false);
      setOrdersError("توکن مدیر پیدا نشد. لطفاً دوباره وارد پنل شوید.");
      return;
    }

    const headers = {
      Authorization: `Bearer ${token}`,
    };

    const fetchDashboardData = async () => {
      try {
        const response = await fetch(
          `${API}/admin/dashboard/today-sales`,
          { method: "GET", headers }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "دریافت فروش امروز ناموفق بود");
        }

        setTodaySales(Number(data.todaySales));
      } catch (error) {
        console.error("خطا در دریافت فروش امروز:", error);
      }

      try {
        const response = await fetch(
          `${API}/admin/dashboard/new-orders`,
          { method: "GET", headers }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "دریافت سفارش‌های جدید ناموفق بود");
        }

        setNewOrders(
          Number(data.newOrders ?? data.new_orders ?? data.count ?? 0)
        );
      } catch (error) {
        console.error("خطا در دریافت سفارش‌های جدید:", error);
      }

      try {
        const response = await fetch(
          `${API}/admin/dashboard/product-stats`,
          { method: "GET", headers }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "دریافت آمار محصولات ناموفق بود");
        }

        setTotalProducts(Number(data.totalProducts));
        setOutOfStockProducts(Number(data.outOfStockProducts));
        setOutOfStockVariants(Number(data.outOfStockVariants));
      } catch (error) {
        console.error("خطا در دریافت آمار محصولات:", error);
      }
    };

    fetchDashboardData();
  }, []);

  useEffect(() => {
    let cancelled = false;

    const fetchAnalytics = async () => {
      try {
        setAnalyticsLoading(true);
        setAnalyticsError("");

        const token = localStorage.getItem("adminToken");

        if (!token) {
          throw new Error("توکن مدیر پیدا نشد. لطفاً دوباره وارد پنل شوید.");
        }

        const response = await fetch(
          `${API}/admin/dashboard/analytics?range=${analyticsRange}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "دریافت گزارش‌های تحلیلی ناموفق بود"
          );
        }

        if (!cancelled) {
          setAnalyticsData(data);
        }
      } catch (error) {
        console.error("خطا در دریافت گزارش تحلیلی:", error);

        if (!cancelled) {
          setAnalyticsError(error.message || "خطا در دریافت گزارش‌ها");
        }
      } finally {
        if (!cancelled) {
          setAnalyticsLoading(false);
        }
      }
    };

    fetchAnalytics();

    return () => {
      cancelled = true;
    };
  }, [analyticsRange, analyticsRetry]);

  const fetchLatestOrders = async () => {
    try {
      setOrdersLoading(true);
      setOrdersError("");

      const token = localStorage.getItem("adminToken");

      if (!token) {
        throw new Error("توکن مدیر پیدا نشد. لطفاً دوباره وارد پنل شوید.");
      }

      const params = new URLSearchParams({
        page: "1",
        limit: "50",
        sort: "newest",
      });

      const response = await fetch(
        `${API}/admin/orders?${params.toString()}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "دریافت آخرین سفارش‌ها ناموفق بود");
      }

      setLatestOrders(
        Array.isArray(data.orders)
          ? data.orders
              .filter((order) => order.status !== "cancelled")
              .slice(0, 5)
          : []
      );
    } catch (error) {
      console.error("خطا در دریافت آخرین سفارش‌ها:", error);
      setOrdersError(error.message || "خطا در دریافت سفارش‌ها");
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    fetchLatestOrders();
  }, []);

  const formattedTodaySales =
    todaySales === null ? "—" : formatPrice(todaySales);

  const formattedNewOrders =
    newOrders === null ? "—" : formatNumber(newOrders);

  const formattedTotalProducts =
    totalProducts === null ? "—" : formatNumber(totalProducts);

  const formattedOutOfStockProducts =
    outOfStockProducts === null ? "—" : formatNumber(outOfStockProducts);

  const formattedOutOfStockVariants =
    outOfStockVariants === null ? "—" : formatNumber(outOfStockVariants);

  const stats = [
    {
      title: "فروش امروز",
      value: formattedTodaySales,
      icon: "↗",
      color: "bg-[#f9e9ed] text-[#bd7888]",
    },
    {
      title: "سفارش‌های جدید",
      value: formattedNewOrders,
      icon: "▣",
      color: "bg-[#f8efe5] text-[#bd916b]",
    },
    {
      title: "تعداد محصولات",
      value: formattedTotalProducts,
      icon: "◇",
      color: "bg-[#eeeaf4] text-[#9180a9]",
    },
    {
      title: "محصولات ناموجود",
      value: (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-[#71615e]">
              محصولات کاملاً ناموجود
            </span>
            <span className="text-lg font-bold text-[#493b3d]">
              {formattedOutOfStockProducts}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-[#71615e]">
              سایز و رنگ ناموجود
            </span>
            <span className="text-lg font-bold text-[#493b3d]">
              {formattedOutOfStockVariants}
            </span>
          </div>
        </div>
      ),
      icon: "!",
      color: "bg-[#f8e9e5] text-[#c77e70]",
    },
  ];

  return (
    <>
      <section className="relative mb-8 overflow-hidden rounded-[24px] bg-gradient-to-l from-[#bd7888] to-[#d7a0a9] p-7 text-white shadow-lg md:p-9">
        <div className="relative z-10 max-w-xl">
          <p className="mb-3 text-xs font-medium text-white/90">
            به پنل مدیریت خوش آمدید
          </p>

          <h2 className="text-2xl font-bold md:text-[28px]">
            روز خوبی داشته باشید!
          </h2>

          <p className="mt-3 text-xs leading-7 text-white md:text-sm">
            از این بخش می‌توانید فروشگاه پشن را مدیریت کنید و وضعیت محصولات،
            سفارش‌ها و موجودی را بررسی کنید.
          </p>
        </div>

        <div className="pointer-events-none absolute -left-8 -top-20 h-64 w-64 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute bottom-[-65px] left-40 h-40 w-40 rounded-full bg-white/10" />

        <div className="absolute left-8 top-1/2 hidden -translate-y-1/2 text-[100px] text-white/15 md:block">
          ♡
        </div>
      </section>

      <div className="mb-5">
        <h3 className="text-base font-bold text-[#493b3d]">
          نمای کلی فروشگاه
        </h3>

        <p className="mt-2 text-xs text-[#71615e]">
          خلاصه‌ای از وضعیت فروشگاه شما
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.title}
            className="rounded-[20px] border border-[#eee7e4] bg-white p-5 shadow-sm transition hover:-translate-y-1"
          >
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-[#71615e]">
                  {stat.title}
                </p>

                {stat.title === "محصولات ناموجود" ? (
                  <div className="mt-4">{stat.value}</div>
                ) : (
                  <p className="mt-4 text-[22px] font-bold text-[#493b3d]">
                    {stat.value}
                  </p>
                )}
              </div>

              <div
                className={`mr-3 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-xl ${stat.color}`}
              >
                {stat.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      <section className="mt-8 overflow-hidden rounded-[22px] border border-[#eee7e4] bg-white shadow-sm">
        <div className="border-b border-[#f0eae6] p-5 md:p-6">
          <h3 className="text-base font-bold text-[#493b3d]">
            گزارش‌های تحلیلی فروشگاه
          </h3>

          <p className="mt-2 text-xs text-[#71615e]">
            بررسی روند فروش و سفارش‌های فروشگاه پشن
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {rangeOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setAnalyticsRange(option.value)}
                className={`rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                  analyticsRange === option.value
                    ? "bg-[#b87989] text-white shadow-sm"
                    : "border border-[#eee2e3] bg-white text-[#79686a] hover:bg-[#faf1f2]"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {analyticsLoading ? (
          <div className="p-12 text-center text-sm text-[#958581]">
            در حال دریافت گزارش‌های تحلیلی...
          </div>
        ) : analyticsError ? (
          <div className="p-8 text-center">
            <p className="text-sm text-[#a87575]">{analyticsError}</p>

            <button
              type="button"
              onClick={() =>
                setAnalyticsRetry((previous) => previous + 1)
              }
              className="mt-4 rounded-xl bg-[#b87989] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#a96779]"
            >
              تلاش مجدد
            </button>
          </div>
        ) : analyticsData ? (
          <div className="p-5 md:p-6">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <div className="rounded-2xl bg-[#fbf1f3] p-4">
                <p className="text-xs text-[#906a74]">مجموع فروش</p>
                <p className="mt-3 text-xl font-bold text-[#a9566b]">
                  {formatPrice(analyticsData.totalSales)}
                </p>
              </div>

              <div className="rounded-2xl bg-[#f8f2eb] p-4">
                <p className="text-xs text-[#92785e]">کل سفارش‌ها</p>
                <p className="mt-3 text-xl font-bold text-[#8c7158]">
                  {formatNumber(analyticsData.totalOrders)}
                </p>
              </div>

              <div className="rounded-2xl bg-[#f0edf5] p-4">
                <p className="text-xs text-[#827294]">
                  سفارش‌های پرداخت‌شده
                </p>
                <p className="mt-3 text-xl font-bold text-[#827294]">
                  {formatNumber(analyticsData.paidOrders)}
                </p>
              </div>

              <div className="rounded-2xl bg-[#f8eded] p-4">
                <p className="text-xs text-[#a87575]">سفارش‌های لغوشده</p>
                <p className="mt-3 text-xl font-bold text-[#a87575]">
                  {formatNumber(analyticsData.cancelledOrders)}
                </p>
              </div>

              <div className="rounded-2xl bg-[#edf3ed] p-4 sm:col-span-2">
                <p className="text-xs text-[#71866d]">
                  میانگین مبلغ سفارش پرداخت‌شده
                </p>
                <p className="mt-3 text-xl font-bold text-[#71866d]">
                  {formatPrice(analyticsData.averageOrderAmount)}
                </p>
              </div>
            </div>

            <div className="mt-7 space-y-5">
              <div className="rounded-2xl border border-[#f0eae6] bg-white p-4 md:p-5">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-[#493b3d]">
                      نمودار فروش
                    </h4>
                    <p className="mt-1 text-xs text-[#958581]">
                      تغییرات مبلغ فروش در بازه انتخاب‌شده
                    </p>
                  </div>

                  <span className="rounded-lg bg-[#fbf1f3] px-3 py-2 text-xs font-semibold text-[#b87989]">
                    تومان
                  </span>
                </div>

                <AnalyticsChart
                  data={
                    Array.isArray(analyticsData.chart)
                      ? analyticsData.chart
                      : []
                  }
                  metric="sales"
                />
              </div>

              <div className="rounded-2xl border border-[#f0eae6] bg-white p-4 md:p-5">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-[#493b3d]">
                      نمودار تعداد سفارش‌ها
                    </h4>
                    <p className="mt-1 text-xs text-[#958581]">
                      تغییرات تعداد سفارش‌های ثبت‌شده در بازه انتخاب‌شده
                    </p>
                  </div>

                  <span className="rounded-lg bg-[#f0edf5] px-3 py-2 text-xs font-semibold text-[#9180a9]">
                    تعداد سفارش
                  </span>
                </div>

                <AnalyticsChart
                  data={
                    Array.isArray(analyticsData.chart)
                      ? analyticsData.chart
                      : []
                  }
                  metric="orders"
                />
              </div>
            </div>
          </div>
        ) : null}
      </section>

      <section className="mt-8 overflow-hidden rounded-[22px] border border-[#eee7e4] bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0eae6] px-5 py-5">
          <div>
            <h3 className="text-sm font-bold text-[#493b3d]">
              آخرین سفارش‌ها
            </h3>

            <p className="mt-2 text-xs text-[#71615e]">
              آخرین سفارش‌های ثبت‌شده (به‌جز سفارش‌های لغوشده)
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate("/admin/orders")}
            className="rounded-xl border border-[#ead9dc] px-4 py-2.5 text-xs font-semibold text-[#a66f7d] transition hover:bg-[#faf1f2]"
          >
            مشاهده همه سفارش‌ها
          </button>
        </div>

        {ordersLoading ? (
          <div className="p-12 text-center text-sm text-[#958581]">
            در حال دریافت آخرین سفارش‌ها...
          </div>
        ) : ordersError ? (
          <div className="p-7 text-center">
            <p className="text-sm text-[#a87575]">{ordersError}</p>

            <button
              type="button"
              onClick={fetchLatestOrders}
              className="mt-4 rounded-xl bg-[#b87989] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#a96779]"
            >
              تلاش مجدد
            </button>
          </div>
        ) : latestOrders.length === 0 ? (
          <div className="p-12 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#faf3f2] text-2xl text-[#b87989]">
              ♡
            </div>

            <p className="text-sm font-semibold text-[#655456]">
              سفارش غیرلغوشده‌ای برای نمایش وجود ندارد
            </p>

            <p className="mt-2 text-xs text-[#a49590]">
              پس از ثبت سفارش توسط مشتری، اطلاعات آن در این قسمت نمایش داده می‌شود.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-right text-sm">
              <thead className="bg-[#fbf8f6] text-xs font-semibold text-[#8c7b77]">
                <tr>
                  <th className="px-5 py-4">شماره سفارش</th>
                  <th className="px-5 py-4">نام مشتری</th>
                  <th className="px-5 py-4">مبلغ نهایی</th>
                  <th className="px-5 py-4">وضعیت سفارش</th>
                  <th className="px-5 py-4">تاریخ ثبت</th>
                  <th className="px-5 py-4">جزئیات</th>
                </tr>
              </thead>

              <tbody>
                {latestOrders.map((order) => {
                  const customerName =
                    [order.first_name, order.last_name]
                      .filter(Boolean)
                      .join(" ") ||
                    order.recipient_name ||
                    "—";

                  return (
                    <tr
                      key={order.id}
                      className="border-t border-[#f1ebe7] transition hover:bg-[#fdfaf9]"
                    >
                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-[#70575c]">
                        {order.order_number || "—"}
                      </td>

                      <td className="px-5 py-4 font-medium text-[#59494a]">
                        {customerName}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-[#59494a]">
                        {formatPrice(order.total_amount)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium ${
                            orderStatusStyles[order.status] ||
                            "bg-[#f4f0ed] text-[#82736f]"
                          }`}
                        >
                          {orderStatusLabels[order.status] ||
                            order.status ||
                            "—"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-xs text-[#958581]">
                        {formatDate(order.created_at)}
                      </td>

                      <td className="px-5 py-4">
                        <button
                          type="button"
                          onClick={() => navigate("/admin/orders")}
                          className="whitespace-nowrap rounded-lg border border-[#ead9dc] px-3 py-2 text-xs font-semibold text-[#a66f7d] transition hover:bg-[#faf1f2]"
                        >
                          مشاهده سفارش
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

// ========================================
// صفحات موقت بخش‌های مدیریت
// ========================================

function AdminPlaceholder({ title }) {
  return (
    <section className="rounded-[22px] border border-[#eee7e4] bg-white p-7 shadow-sm">
      <h3 className="text-lg font-bold text-[#493b3d]">{title}</h3>

      <p className="mt-3 text-sm leading-7 text-[#71615e]">
        صفحه {title} ایجاد شده است. در مرحله بعد امکانات این بخش را به بک‌اند
        فروشگاه متصل می‌کنیم تا اطلاعات واقعی نمایش داده شوند و امکان مدیریت
        آن‌ها فراهم شود.
      </p>
    </section>
  );
}

// ========================================
// پنل مدیریت اصلی
// ========================================

function AdminDashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState(["مدیریت فروشگاه"]);

  const location = useLocation();

  const currentPage =
    allPages.find((page) => page.path === location.pathname)?.title ||
    "داشبورد";

  const toggleGroup = (title) => {
    setOpenGroups((previous) =>
      previous.includes(title)
        ? previous.filter((item) => item !== title)
        : [...previous, title]
    );
  };

  const handleLogout = async () => {
    const token = localStorage.getItem("adminToken");

    try {
      if (token) {
        await fetch(`${API}/admin/logout`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      }
    } catch (error) {
      console.error("خطا در خروج مدیر:", error);
    } finally {
      localStorage.removeItem("adminToken");
      localStorage.removeItem("adminInfo");
      window.location.href = "/admin/login";
    }
  };

  return (
    <div dir="rtl" className="min-h-screen bg-[#faf8f6] text-[#403536]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#302426]/40 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed right-0 top-0 z-50 flex h-screen w-[270px] flex-col border-l border-[#eee5e2] bg-white transition-transform duration-300 ${
          sidebarOpen ? "translate-x-0" : "translate-x-full"
        } lg:translate-x-0`}
      >
        <div className="flex h-24 items-center justify-between border-b border-[#f3ece9] px-7">
          <div>
            <h1 className="text-[27px] font-bold tracking-[3px] text-[#b97585]">
              PASHEN
            </h1>

            <p className="mt-1 text-[11px] font-medium tracking-wider text-[#786764]">
              ADMINISTRATION PANEL
            </p>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="text-2xl text-[#786764] lg:hidden"
          >
            ×
          </button>
        </div>

        <nav className="flex-1 space-y-2 overflow-y-auto px-5 py-7">
          <p className="mb-4 px-3 text-[11px] font-bold tracking-wider text-[#81716e]">
            منوی مدیریت
          </p>

          {menuGroups.map((group) => {
            const isOpen = openGroups.includes(group.title);

            return (
              <div key={group.title}>
                <button
                  onClick={() => toggleGroup(group.title)}
                  className="flex w-full items-center justify-between rounded-xl px-4 py-3 text-right text-[13px] font-bold text-[#625250] transition hover:bg-[#fcf5f5] hover:text-[#b36f80]"
                >
                  <span className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#faf3f2] text-lg text-[#b97585]">
                      {group.icon}
                    </span>

                    {group.title}
                  </span>

                  <span
                    className={`text-xs transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  >
                    ▼
                  </span>
                </button>

                {isOpen && (
                  <div className="mr-5 mt-1 space-y-1 border-r border-[#f0dce1] pr-3">
                    {group.items.map((item) => (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        end={item.path === "/admin"}
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-xl px-3 py-3 text-[12px] transition ${
                            isActive
                              ? "bg-[#f7e9ec] font-bold text-[#a9566b]"
                              : "font-medium text-[#625250] hover:bg-[#fcf5f5] hover:text-[#a9566b]"
                          }`
                        }
                      >
                        <span className="text-base">{item.icon}</span>
                        {item.title}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="mt-auto p-5">
          <div className="mb-4 rounded-2xl bg-[#faf3f2] p-4">
            <p className="text-xs font-bold text-[#9e6975]">
              فروشگاه پشن
            </p>

            <p className="mt-2 text-[11px] font-medium leading-6 text-[#786764]">
              مدیریت فروشگاه، محصولات و سفارش‌ها
            </p>
          </div>

          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-[#ad6262] transition hover:bg-red-50"
          >
            <span className="text-lg">↪</span>
            خروج از حساب
          </button>
        </div>
      </aside>

      <main className="min-h-screen lg:mr-[270px]">
        <header className="sticky top-0 z-30 flex h-[82px] items-center justify-between border-b border-[#eee7e4] bg-white/90 px-5 backdrop-blur-xl md:px-9">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl bg-[#f8edef] px-3 py-2 text-xl text-[#a9566b] lg:hidden"
            >
              ☰
            </button>

            <div>
              <p className="text-[11px] font-medium text-[#766461]">
                پنل مدیریت / {currentPage}
              </p>

              <h2 className="mt-1 text-base font-bold text-[#493b3d]">
                {currentPage}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-left sm:block">
              <p className="text-xs font-bold text-[#514345]">
                مدیر فروشگاه
              </p>

              <p className="mt-1 text-[10px] font-medium text-[#766461]">
                مدیر کل
              </p>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#f0dce1] bg-[#f8e9ec] text-lg font-bold text-[#a9566b]">
              پ
            </div>
          </div>
        </header>

        <div className="p-5 md:p-9">
          <Routes>
            <Route index element={<DashboardHome />} />

            {allPages
              .filter((page) => page.path !== "/admin")
              .map((page) => {
                const routePath = page.path.replace("/admin/", "");

                let element;

                switch (page.path) {
                  case "/admin/products":
                    element = <AdminProducts />;
                    break;

                  case "/admin/categories":
                    element = <AdminCategories />;
                    break;

                  case "/admin/subcategories":
                    element = <AdminSubcategories />;
                    break;

                  case "/admin/inventory":
                    element = <AdminInventory />;
                    break;

                  case "/admin/orders":
                    element = <AdminOrders />;
                    break;

                  case "/admin/customers":
                    element = <AdminCustomers />;
                    break;

                  case "/admin/pages/about":
                    element = <AdminAbout />;
                    break;

                  case "/admin/pages/contact":
                    element = <AdminContact />;
                    break;

                  case "/admin/pages/faq":
                    element = <AdminFAQ />;
                    break;

                  case "/admin/pages/shipping":
                    element = <AdminShipping />;
                    break;

                  case "/admin/homepage/banners":
                    element = <AdminBanners />;
                    break;

                  case "/admin/homepage/collections":
                    element = <AdminCollections />;
                    break;

                  case "/admin/site-content":
                    element = <AdminSiteContent />;
                    break;

                  case "/admin/discounts":
                    element = <AdminDiscounts />;
                    break;

                  case "/admin/profile":
                    element = <AdminProfile />;
                    break;

                  case "/admin/admins":
                    element = <AdminManagers />;
                    break;

                  case "/admin/activity":
                    element = <AdminActivity />;
                    break;

                  default:
                    element = <AdminPlaceholder title={page.title} />;
                }

                return (
                  <Route
                    key={page.path}
                    path={routePath}
                    element={element}
                  />
                );
              })}
          </Routes>

          <p className="mt-8 text-center text-[10px] font-medium text-[#81716e]">
            PASHEN ADMIN PANEL
          </p>
        </div>
      </main>
    </div>
  );
}

export default AdminDashboard;
