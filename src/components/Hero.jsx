
import { useEffect, useRef, useState } from "react";
import {
  FiArrowLeft,
  FiChevronLeft,
  FiChevronRight,
} from "react-icons/fi";
import { Link } from "react-router-dom";

import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";

import "swiper/css";

const API_URL = "http://localhost:5000/api";
const SERVER_URL = "http://localhost:5000";

function getImageUrl(image) {
  if (!image) return "";
  return image.startsWith("http") ? image : `${SERVER_URL}${image}`;
}

function Hero() {
  const swiperRef = useRef(null);
  const [homepageBanners, setHomepageBanners] = useState([]);

  // دریافت بنرهای ثبت‌شده در پنل مدیریت
  useEffect(() => {
    async function fetchHomepageBanners() {
      try {
        const response = await fetch(`${API_URL}/homepage/banners`);
        const data = await response.json();

        if (!response.ok || !data.success || !Array.isArray(data.banners)) {
          return;
        }

        const slides = data.banners
          .filter((banner) => banner.is_active && banner.image)
          .sort(
            (a, b) =>
              Number(a.sort_order || 0) - Number(b.sort_order || 0)
          )
          .map((banner) => ({
            id: `homepage-banner-${banner.id}`,
            image: getImageUrl(banner.image),
            title: banner.title || "",
            subtitle: banner.subtitle || "",
            description: banner.description || "",
            button_text: banner.button_text || "مشاهده محصولات",
            link: banner.button_link || "/products",
          }));

        setHomepageBanners(slides);
      } catch (error) {
        console.error("Fetch homepage banners error:", error);
      }
    }

    fetchHomepageBanners();
  }, []);

  // فقط بنرهای پنل مدیریت نمایش داده می‌شوند
  const slides = homepageBanners;

  return (
    <section className="w-full">
      <div className="relative w-full overflow-hidden">
        {slides.length > 0 ? (
          <Swiper
            key={slides.map((slide) => slide.id).join("-")}
            modules={[Autoplay]}
            spaceBetween={0}
            slidesPerView={1}
            loop={slides.length > 1}
            autoplay={{
              delay: 4000,
              disableOnInteraction: false,
            }}
            onSwiper={(swiper) => {
              swiperRef.current = swiper;
            }}
            className="w-full"
          >
            {slides.map((slide) => (
              <SwiperSlide key={slide.id}>
                <div className="relative w-full overflow-hidden">
                  <img
                    src={slide.image}
                    alt={slide.title || "بنر فروشگاه"}
                    className="
                      h-[260px]
                      w-full
                      object-cover
                      sm:h-[300px]
                      md:h-[380px]
                      lg:h-[460px]
                      xl:h-[520px]
                    "
                  />

                  <div className="
                    absolute inset-0
                    bg-gradient-to-l
                    from-black/35
                    via-black/10
                    to-transparent
                  " />

                  <div className="
                    absolute inset-0
                    flex flex-col
                    items-start
                    justify-center
                    gap-4
                    pr-10
                    pl-6
                    md:gap-5
                    md:pr-16
                    md:pl-10
                    lg:gap-7
                    lg:pr-20
                    lg:pl-16
                    xl:gap-8
                    xl:pr-28
                    xl:pl-20
                  ">
                    <div className="text-right">
                      <h1 className="
                        text-xl
                        font-medium
                        leading-[1.8]
                        text-white
                        drop-shadow-sm
                        sm:text-2xl
                        md:text-3xl
                        lg:text-5xl
                        lg:leading-[1.7]
                        xl:text-6xl
                      ">
                        {slide.title}
                        <span className="block">{slide.subtitle}</span>
                      </h1>

                      <p className="
                        mt-2
                        text-xs
                        leading-6
                        text-white/90
                        sm:text-sm
                        md:mt-3
                        md:text-base
                        lg:mt-4
                        lg:text-xl
                        xl:text-2xl
                      ">
                        {slide.description}
                      </p>
                    </div>

                    <Link to={slide.link}>
                      <button
                        type="button"
                        className="
                          group flex h-9 w-36 shrink-0
                          items-center justify-center gap-1.5
                          whitespace-nowrap rounded-full
                          bg-[#C98F92] px-4 shadow-md
                          transition-all duration-500
                          ease-out hover:bg-[#A9686C]
                          sm:h-10 sm:w-40
                          md:h-11 md:w-44 md:gap-2
                          lg:h-12 lg:w-44
                          xl:h-14 xl:w-48
                        "
                      >
                        <span className="
                          whitespace-nowrap text-[11px]
                          font-medium text-white
                          sm:text-xs md:text-sm lg:text-base
                        ">
                          {slide.button_text}
                        </span>

                        <FiArrowLeft className="
                          h-4 w-4 shrink-0 text-white
                          transition-transform duration-300
                          group-hover:-translate-x-1
                          md:h-5 md:w-5 lg:h-5 lg:w-5
                          xl:h-6 xl:w-6
                        " />
                      </button>
                    </Link>
                  </div>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        ) : (
          <div className="
            flex h-[260px] w-full items-center justify-center
            bg-[#f8f3f2]
            sm:h-[300px]
            md:h-[380px]
            lg:h-[460px]
            xl:h-[520px]
          ">
            <p className="text-sm text-gray-500">
              هنوز بنری در پنل مدیریت ثبت نشده است.
            </p>
          </div>
        )}

        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => swiperRef.current?.slideNext()}
              aria-label="اسلاید بعدی"
              className="
                absolute right-3 top-1/2 z-20
                flex h-7 w-7 -translate-y-1/2
                items-center justify-center rounded-full
                bg-black/10 text-white backdrop-blur-[2px]
                transition-all duration-300 hover:bg-black/20
                sm:right-4 sm:h-8 sm:w-8
                md:right-5 md:h-9 md:w-9
                lg:right-7 lg:h-10 lg:w-10
                xl:right-10 xl:h-11 xl:w-11
              "
            >
              <FiChevronRight className="h-4 w-4 md:h-5 md:w-5 lg:h-6 lg:w-6" />
            </button>

            <button
              type="button"
              onClick={() => swiperRef.current?.slidePrev()}
              aria-label="اسلاید قبلی"
              className="
                absolute left-3 top-1/2 z-20
                flex h-7 w-7 -translate-y-1/2
                items-center justify-center rounded-full
                bg-black/10 text-white backdrop-blur-[2px]
                transition-all duration-300 hover:bg-black/20
                sm:left-4 sm:h-8 sm:w-8
                md:left-5 md:h-9 md:w-9
                lg:left-7 lg:h-10 lg:w-10
                xl:left-10 xl:h-11 xl:w-11
              "
            >
              <FiChevronLeft className="h-4 w-4 md:h-5 md:w-5 lg:h-6 lg:w-6" />
            </button>
          </>
        )}
      </div>
    </section>
  );
}

export default Hero;
