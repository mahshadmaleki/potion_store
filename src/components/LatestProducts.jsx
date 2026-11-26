
import { useEffect, useState } from "react";
import { FiArrowLeft } from "react-icons/fi";
import { Link } from "react-router-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";

import ProductCard from "./ProductCard";

function LatestProducts() {
  const [products, setProducts] = useState([]);
  const [settings, setSettings] = useState({
    is_active: true,
    title: "جدیدترین محصولات",
    product_limit: 10,
    view_all_link: "/products",
  });

  useEffect(() => {
    async function loadSection() {
      try {
        const [productsResponse, settingsResponse] = await Promise.all([
          fetch("http://localhost:5000/api/products?sort=newest"),
          fetch("http://localhost:5000/api/homepage/product-sections"),
        ]);

        if (!productsResponse.ok || !settingsResponse.ok) {
          throw new Error("دریافت اطلاعات بخش محصولات ناموفق بود");
        }

        const productsData = await productsResponse.json();
        const settingsData = await settingsResponse.json();

        const section = settingsData.sections?.find(
          (item) => item.section_key === "latest"
        );

        if (section) {
          setSettings(section);
        }

        const productList = Array.isArray(productsData)
          ? productsData
          : productsData.products || [];

        setProducts(
          productList.slice(
            0,
            section?.product_limit || 10
          )
        );
      } catch (error) {
        console.error("Latest products error:", error);
      }
    }

    loadSection();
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
          mb-5
          flex
          items-end
          justify-between
          sm:mb-6
          md:mb-7
          lg:mb-8
        "
      >
        <div>
          <p
            className="mb-1 text-[9px] tracking-[0.2em] sm:text-[10px]"
            style={{ color: "var(--site-accent)" }}
          >
            LATEST PRODUCTS
          </p>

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
        </div>

        <Link
          to={settings.view_all_link || "/products"}
          className="
            flex
            items-center
            gap-1
            text-[10px]
            font-medium
            transition-opacity
            duration-300
            hover:opacity-70
            sm:text-xs
            md:text-sm
          "
          style={{ color: "var(--site-accent)" }}
        >
          <span>مشاهده همه</span>
          <FiArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4 md:h-5 md:w-5" />
        </Link>
      </div>

      {products.length > 0 && (
        <Swiper
          spaceBetween={10}
          slidesPerView={2.2}
          dir="rtl"
          breakpoints={{
            480: { slidesPerView: 2.2, spaceBetween: 10 },
            640: { slidesPerView: 3, spaceBetween: 12 },
            768: { slidesPerView: 3.5, spaceBetween: 14 },
            1024: { slidesPerView: 4, spaceBetween: 16 },
            1280: { slidesPerView: 5, spaceBetween: 18 },
            1536: { slidesPerView: 5.5, spaceBetween: 20 },
          }}
        >
          {products.map((item) => (
            <SwiperSlide key={item.id}>
              <ProductCard item={item} />
            </SwiperSlide>
          ))}
        </Swiper>
      )}
    </section>
  );
}

export default LatestProducts;
