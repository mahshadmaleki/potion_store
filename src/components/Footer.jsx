
import { useEffect, useState } from "react";
import { FiInstagram } from "react-icons/fi";
import { Link } from "react-router-dom";

const API = "http://localhost:5000/api";

const defaultFooterSettings = {
  brand_name: "Poshen",
  brand_description: "زیبایی و آرامش را به لحظه‌های استراحتت بیاور.",
  quick_links_title: "دسترسی سریع",
  quick_links: [
    { label: "خانه", url: "/" },
    { label: "فروشگاه", url: "/products" },
    { label: "علاقه‌مندی‌ها", url: "/wishlist" },
    { label: "سبد خرید", url: "/cart" },
  ],
  support_title: "پشتیبانی",
  support_links: [
    { label: "سؤالات متداول", url: "/faq" },
    { label: "روش ارسال", url: "/shipping" },
    { label: "شرایط بازگشت", url: "/returns" },
    { label: "تماس با ما", url: "/contact" },
  ],
  instagram_text: "ما را در اینستاگرام دنبال کنید",
  instagram_username: "@poshen.store",
  instagram_url: "https://instagram.com/poshen.store",
};

function Footer() {
  const [settings, setSettings] = useState(defaultFooterSettings);

  useEffect(() => {
    async function loadFooter() {
      try {
        const response = await fetch(`${API}/homepage/footer`);

        if (!response.ok) {
          throw new Error("دریافت تنظیمات فوتر ناموفق بود");
        }

        const data = await response.json();
        const footerData = data.settings || data;

        setSettings({
          ...defaultFooterSettings,
          ...footerData,
          quick_links: Array.isArray(footerData.quick_links)
            ? footerData.quick_links
            : defaultFooterSettings.quick_links,
          support_links: Array.isArray(footerData.support_links)
            ? footerData.support_links
            : defaultFooterSettings.support_links,
        });
      } catch (error) {
        console.error("Footer loading error:", error);
      }
    }

    loadFooter();
  }, []);

  function renderLinks(links) {
    if (!Array.isArray(links)) return null;

    return links.map((item, index) => {
      const label =
        typeof item === "string"
          ? item
          : item.label || item.title || "";

      const url =
        typeof item === "string"
          ? "/"
          : item.url || "/";

      if (!label.trim()) return null;

      return (
        <Link
          key={`${label}-${index}`}
          to={url}
          onClick={() => {
            if (url === "/") {
              window.scrollTo({
                top: 0,
                left: 0,
                behavior: "smooth",
              });
            }
          }}
          className="transition-colors duration-300 hover:text-[#A9686C]"
        >
          {label}
        </Link>
      );
    });
  }

  return (
    <footer
      className="
        mt-10
        bg-[#F9E9E8]
        px-5
        pb-24
        pt-10
        sm:px-8
        sm:pt-12
        md:px-10
        md:pb-16
        md:pt-14
        lg:px-14
        lg:pt-16
        xl:px-20
        xl:pt-20
      "
    >
      <div className="mx-auto max-w-7xl">
        {/* Brand + Navigation */}
        <div
          className="
            flex
            flex-col
            gap-10
            lg:grid
            lg:grid-cols-[1.2fr_1fr_1fr]
            lg:gap-12
            xl:gap-20
          "
        >
          {/* Brand */}
          <div className="text-center lg:text-right">
            <h2
              className="
                font-serif
                text-3xl
                font-medium
                tracking-wide
                text-[#3B3030]
                sm:text-4xl
                md:text-[40px]
              "
            >
              {settings.brand_name}
            </h2>

            <p
              className="
                mx-auto
                mt-3
                max-w-[280px]
                text-xs
                leading-6
                text-[#857676]
                sm:text-sm
                lg:mx-0
                lg:max-w-[300px]
                lg:text-sm
                xl:text-base
              "
            >
              {settings.brand_description}
            </p>
          </div>

          {/* Quick Links */}
          <div className="text-center lg:text-right">
            <h3
              className="
                mb-4
                text-sm
                font-bold
                text-[#3B3030]
                md:text-base
                lg:text-lg
              "
            >
              {settings.quick_links_title}
            </h3>

            <div
              className="
                flex
                flex-col
                gap-3
                text-xs
                text-[#857676]
                md:text-sm
                lg:text-sm
              "
            >
              {renderLinks(settings.quick_links)}
            </div>
          </div>

          {/* Support */}
          <div className="text-center lg:text-right">
            <h3
              className="
                mb-4
                text-sm
                font-bold
                text-[#3B3030]
                md:text-base
                lg:text-lg
              "
            >
              {settings.support_title}
            </h3>

            <div
              className="
                flex
                flex-col
                gap-3
                text-xs
                text-[#857676]
                md:text-sm
                lg:text-sm
              "
            >
              {renderLinks(settings.support_links)}
            </div>
          </div>
        </div>

        {/* Instagram */}
        <div
          className="
            mt-10
            border-y
            border-[#E9DAD5]
            py-7
            md:mt-12
            md:py-8
            lg:mt-14
            lg:flex
            lg:items-center
            lg:justify-between
          "
        >
          <p className="text-center text-xs text-[#857676] md:text-sm lg:text-right">
            {settings.instagram_text}
          </p>

          <a
            href={settings.instagram_url}
            target="_blank"
            rel="noreferrer"
            dir="ltr"
            className="
              mt-3
              flex
              items-center
              justify-center
              gap-2
              text-sm
              font-medium
              text-[#3B3030]
              transition-colors
              duration-300
              hover:text-[#A9686C]
              lg:mt-0
            "
          >
            <FiInstagram className="h-4 w-4 md:h-5 md:w-5" />
            <span>{settings.instagram_username}</span>
          </a>
        </div>

        {/* Bottom */}
        <div className="mt-6 text-center md:mt-7">
          <p className="text-[10px] text-[#A89494] md:text-xs">
            © 2026 {settings.brand_name} — تمامی حقوق محفوظ است.
          </p>

          <p
            dir="ltr"
            className="
              mt-2
              text-[10px]
              tracking-wide
              text-[#A89494]
              transition-colors
              duration-300
              hover:text-[#A9686C]
              md:text-xs
            "
          >
            Designed &amp; Developed by [Mahshad Maleki]
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
