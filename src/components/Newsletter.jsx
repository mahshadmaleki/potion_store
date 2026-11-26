
import { useEffect, useState } from "react";
import { FiInstagram, FiArrowRight } from "react-icons/fi";

const API = "http://localhost:5000/api";

function Newsletter() {
  const [settings, setSettings] = useState({
    is_active: true,
    title: "ما رو در اینستاگرام دنبال کنید",
    description: "جدیدترین محصولات و تخفیف‌های Poshen رو از دست نده",
    button_label: "@poshen.store",
    link_url: "https://instagram.com/poshen.store",
  });

  useEffect(() => {
    async function loadInstagramSettings() {
      try {
        const response = await fetch(`${API}/homepage/instagram`);
        const data = await response.json();

        if (response.ok && data.settings) {
          setSettings((prev) => ({
            ...prev,
            ...data.settings,
          }));
        }
      } catch (error) {
        console.error("خطا در دریافت تنظیمات اینستاگرام:", error);
      }
    }

    loadInstagramSettings();
  }, []);

  if (!settings.is_active) return null;

  return (
    <section
      className="
        w-full
        px-4
        py-8
        sm:px-6
        sm:py-10
        md:px-10
        md:py-14
        lg:px-14
        lg:py-16
        xl:px-20
        xl:py-20
      "
      style={{
        backgroundColor: "var(--site-background)",
        fontFamily: "var(--site-font), sans-serif",
      }}
    >
      <div
        className="
          flex
          flex-col
          items-center
          justify-center
          px-5
          py-8
          text-center
          sm:px-8
          sm:py-10
          md:px-10
          md:py-12
          lg:py-14
          xl:py-16
        "
        style={{
          backgroundColor: "var(--site-secondary)",
          borderRadius: "var(--site-radius)",
        }}
      >
        <div
          className="
            mb-3
            flex
            h-11
            w-11
            items-center
            justify-center
            rounded-full
            bg-white
            sm:h-12
            sm:w-12
            md:mb-4
            md:h-14
            md:w-14
            lg:h-16
            lg:w-16
          "
        >
          <FiInstagram
            className="
              h-5
              w-5
              sm:h-[22px]
              sm:w-[22px]
              md:h-6
              md:w-6
              lg:h-7
              lg:w-7
            "
            style={{ color: "var(--site-accent)" }}
          />
        </div>

        <h2
          className="
            text-base
            font-bold
            sm:text-lg
            md:text-xl
            lg:text-2xl
          "
          style={{ color: "var(--site-primary)" }}
        >
          {settings.title}
        </h2>

        <p
          className="
            mt-2
            text-[11px]
            leading-6
            sm:text-xs
            md:text-sm
            lg:text-base
          "
          style={{ color: "var(--site-text)", opacity: 0.75 }}
        >
          {settings.description}
        </p>

        <a
          dir="ltr"
          href={settings.link_url}
          target="_blank"
          rel="noreferrer"
          className="
            group
            mt-5
            flex
            h-9
            items-center
            justify-center
            gap-1.5
            rounded-full
            px-5
            text-[11px]
            text-white
            transition-all
            duration-300
            hover:opacity-80
            sm:h-10
            sm:px-6
            sm:text-xs
            md:mt-6
            md:h-11
            md:w-40
            md:text-sm
            lg:h-12
            lg:w-44
            lg:text-base
          "
          style={{ backgroundColor: "var(--site-accent)" }}
        >
          <span>{settings.button_label}</span>

          <FiArrowRight
            className="
              h-3.5
              w-3.5
              transition-transform
              duration-300
              group-hover:translate-x-1
              sm:h-4
              sm:w-4
              md:h-5
              md:w-5
            "
          />
        </a>
      </div>
    </section>
  );
}

export default Newsletter;
