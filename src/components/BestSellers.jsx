
import { useEffect, useState } from "react";
import { FiArrowLeft } from "react-icons/fi";
import { Link } from "react-router-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";

import ProductCard from "./ProductCard";

function BestSellers() {
  const [products, setProducts] = useState([]);
  const [settings, setSettings] = useState({
    is_active: true,
    title: "پرفروش‌ترین‌ها",
    product_limit: 10,
    view_all_link: "/products?sort=bestsellers",
  });

  useEffect(() => {
    async function loadBestSellers() {
      try {
        const settingsResponse = await fetch(
          "http://localhost:5000/api/homepage/product-sections"
        );

        if (!settingsResponse.ok) {
          throw new Error("دریافت تنظیمات پرفروش‌ترین‌ها ناموفق بود");
        }

        const settingsData = await settingsResponse.json();

        const section = settingsData.sections?.find(
          (item) => item.section_key === "bestsellers"
        );

        if (section) {
          setSettings(section);
        }

        const limit = section?.product_limit || 10;

        const productsResponse = await fetch(
          `http://localhost:5000/api/products/bestsellers?limit=${limit}`
        );

        if (!productsResponse.ok) {
          throw new Error("دریافت محصولات پرفروش ناموفق بود");
        }

        const productsData = await productsResponse.json();

        const productList = Array.isArray(productsData)
          ? productsData
          : productsData.products || [];

        setProducts(productList);
      } catch (error) {
        console.error("Best sellers error:", error);
      }
    }

    loadBestSellers();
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
    >
      {/* Header */}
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
            className="
              mb-1
              text-[9px]
              tracking-[0.2em]
              text-[#C98F92]
              sm:text-[10px]
            "
          >
            BEST SELLERS
          </p>

          <h2
            className="
              text-base
              font-bold
              text-[#3B3030]
              sm:text-lg
              md:text-xl
              lg:text-2xl
            "
          >
            {settings.title}
          </h2>
        </div>

        <Link
          to={settings.view_all_link || "/products?sort=bestsellers"}
          className="
            flex
            items-center
            gap-1
            text-[10px]
            font-medium
            text-[#C98F92]
            transition-colors
            duration-300
            hover:text-[#A9686C]
            sm:text-xs
            md:text-sm
          "
        >
          <span>مشاهده همه</span>

          <FiArrowLeft
            className="
              h-3.5
              w-3.5
              sm:h-4
              sm:w-4
              md:h-5
              md:w-5
            "
          />
        </Link>
      </div>

      {/* Products */}
      {products.length > 0 && (
        <Swiper
          spaceBetween={10}
          slidesPerView={2.2}
          dir="rtl"
          breakpoints={{
            480: {
              slidesPerView: 2.2,
              spaceBetween: 10,
            },

            640: {
              slidesPerView: 3,
              spaceBetween: 12,
            },

            768: {
              slidesPerView: 3.5,
              spaceBetween: 14,
            },

            1024: {
              slidesPerView: 4,
              spaceBetween: 16,
            },

            1280: {
              slidesPerView: 5,
              spaceBetween: 18,
            },

            1536: {
              slidesPerView: 5.5,
              spaceBetween: 20,
            },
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

export default BestSellers;
