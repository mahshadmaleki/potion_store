
import { useState } from "react";
import { NavLink, Routes, Route, useLocation } from "react-router-dom";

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

function DashboardHome() {
  const stats = [
    {
      title: "فروش امروز",
      value: "—",
      icon: "↗",
      color: "bg-[#f9e9ed] text-[#bd7888]",
    },
    {
      title: "سفارش‌های جدید",
      value: "—",
      icon: "▣",
      color: "bg-[#f8efe5] text-[#bd916b]",
    },
    {
      title: "تعداد محصولات",
      value: "—",
      icon: "◇",
      color: "bg-[#eeeaf4] text-[#9180a9]",
    },
    {
      title: "محصولات ناموجود",
      value: "—",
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
              <div>
                <p className="text-xs font-medium text-[#71615e]">
                  {stat.title}
                </p>

                <p className="mt-4 text-[22px] font-bold text-[#493b3d]">
                  {stat.value}
                </p>
              </div>

              <div
                className={`flex h-12 w-12 items-center justify-center rounded-2xl text-xl ${stat.color}`}
              >
                {stat.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      <section className="mt-8 rounded-[22px] border border-[#eee7e4] bg-white p-6">
        <h3 className="text-sm font-bold text-[#493b3d]">
          آخرین سفارش‌ها
        </h3>

        <p className="mt-2 text-xs text-[#71615e]">
          در مرحله بعد این قسمت را به اطلاعات واقعی سفارش‌ها وصل می‌کنیم.
        </p>
      </section>
    </>
  );
}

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
        await fetch("http://localhost:5000/api/admin/logout", {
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
  .map((page) => (
    <Route
      key={page.path}
      path={page.path.replace("/admin/", "")}
      element={
        page.path === "/admin/products" ? (
          <AdminProducts />
        ) : page.path === "/admin/categories" ? (
          <AdminCategories />
        ) : page.path === "/admin/subcategories" ? (
          <AdminSubcategories />
        ) : page.path === "/admin/inventory" ? (
          <AdminInventory />
          ) : page.path === "/admin/orders" ? (
  <AdminOrders />
  ) : page.path === "/admin/customers" ? (
  <AdminCustomers />
  ) : page.path === "/admin/pages/about" ? (
  <AdminAbout />
  ) : page.path === "/admin/pages/contact" ? (
  <AdminContact />
  ) : page.path === "/admin/pages/faq" ? (
  <AdminFAQ />
  ) : page.path === "/admin/pages/shipping" ? (
  <AdminShipping />
  ) : page.path === "/admin/homepage/banners" ? (
  <AdminBanners />
  ) : page.path === "/admin/homepage/collections" ? (
  <AdminCollections />
  ) : page.path === "/admin/site-content" ? (
  <AdminSiteContent />
  ) : page.path === "/admin/discounts" ? (
  <AdminDiscounts />
        ) : page.path === "/admin/profile" ? (
          <AdminProfile />
        ) : page.path === "/admin/admins" ? (
          <AdminManagers />
        ) : (
          <AdminPlaceholder title={page.title} />
        )
      }
    />
  ))}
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
