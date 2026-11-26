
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

  const siteColors = {
    primary: "var(--site-primary)",
    secondary: "var(--site-secondary)",
    accent: "var(--site-accent)",
    background: "var(--site-background)",
    text: "var(--site-text)",
  };

  const radiusStyle = {
    borderRadius: "var(--site-radius)",
  };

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
          className="transition-opacity duration-300 hover:opacity-70"
          style={{ color: siteColors.text }}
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
      style={{
        backgroundColor: siteColors.secondary,
        color: siteColors.text,
        fontFamily: "var(--site-font), sans-serif",
        borderRadius: `${getComputedStyle(document.documentElement).getPropertyValue("--site-radius").trim() || "12px"} ${getComputedStyle(document.documentElement).getPropertyValue("--site-radius").trim() || "12px"} 0 0`,
      }}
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
                sm:text-4xl
                md:text-[40px]
              "
              style={{ color: siteColors.primary }}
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
                sm:text-sm
                lg:mx-0
                lg:max-w-[300px]
                lg:text-sm
                xl:text-base
              "
              style={{ color: siteColors.text }}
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
                md:text-base
                lg:text-lg
              "
              style={{ color: siteColors.primary }}
            >
              {settings.quick_links_title}
            </h3>

            <div className="flex flex-col gap-3 text-xs md:text-sm lg:text-sm">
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
                md:text-base
                lg:text-lg
              "
              style={{ color: siteColors.primary }}
            >
              {settings.support_title}
            </h3>

            <div className="flex flex-col gap-3 text-xs md:text-sm lg:text-sm">
              {renderLinks(settings.support_links)}
            </div>
          </div>
        </div>

        {/* Instagram */}
 <div
  className="
    mt-10
    border-y
    py-7
    md:mt-12
    md:py-8
    lg:mt-14
    lg:flex
    lg:items-center
    lg:justify-between
  "
  style={{
    borderColor: "rgba(59, 48, 48, 0.18)",
  }}
>
          <p
            className="text-center text-xs md:text-sm lg:text-right"
            style={{ color: siteColors.text }}
          >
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
              transition-opacity
              duration-300
              hover:opacity-70
              lg:mt-0
            "
            style={{ color: siteColors.primary }}
          >
            <FiInstagram className="h-4 w-4 md:h-5 md:w-5" />
            <span>{settings.instagram_username}</span>
          </a>
        </div>

        {/* Bottom */}
        <div className="mt-6 text-center md:mt-7">
          <p
            className="text-[10px] md:text-xs"
            style={{ color: siteColors.text }}
          >
            © 2026 {settings.brand_name} — تمامی حقوق محفوظ است.
          </p>

          <p
            dir="ltr"
            className="
              mt-2
              text-[10px]
              tracking-wide
              transition-opacity
              duration-300
              hover:opacity-70
              md:text-xs
            "
            style={{ color: siteColors.text }}
          >
            Designed &amp; Developed by [Mahshad Maleki]
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
