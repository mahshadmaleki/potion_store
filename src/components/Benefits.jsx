
import { useEffect, useState } from "react";
import {
  FiTruck,
  FiPackage,
  FiShield,
  FiCreditCard,
} from "react-icons/fi";

const API_URL = "http://localhost:5000";

const iconMap = {
  truck: FiTruck,
  package: FiPackage,
  shield: FiShield,
  "credit-card": FiCreditCard,
};

function Benefits() {
  const [settings, setSettings] = useState(null);
  const [benefits, setBenefits] = useState([]);

  useEffect(() => {
    const fetchBenefits = async () => {
      try {
        const response = await fetch(
          `${API_URL}/api/homepage/benefits`
        );

        if (!response.ok) {
          throw new Error("خطا در دریافت اطلاعات مزایا");
        }

        const data = await response.json();

        if (data.success) {
          setSettings(data.settings);
          setBenefits(
            (data.benefits || []).sort(
              (a, b) => a.sort_order - b.sort_order
            )
          );
        }
      } catch (error) {
        console.error("Benefits error:", error);
      }
    };

    fetchBenefits();
  }, []);

  if (settings?.is_active === false) {
    return null;
  }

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
      {/* Title */}
      <div className="mb-7 text-center md:mb-10 lg:mb-12">
        <p
          className="mb-1 text-[9px] tracking-[0.2em] sm:text-[10px]"
          style={{ color: "var(--site-accent)" }}
        >
          {settings?.eyebrow || "POSHEN SERVICE"}
        </p>

        <h2
          className="text-lg font-bold sm:text-xl md:text-2xl"
          style={{ color: "var(--site-primary)" }}
        >
          {settings?.title || "چرا Poshen؟"}
        </h2>
      </div>

      {/* Benefits */}
      <div
        className="
          grid
          grid-cols-2
          gap-x-6
          gap-y-9
          sm:gap-x-10
          sm:gap-y-10
          md:gap-x-14
          md:gap-y-12
          lg:grid-cols-4
          lg:gap-6
          xl:gap-10
        "
      >
        {benefits.map((benefit) => {
          const Icon = iconMap[benefit.icon] || FiShield;

          return (
            <div
              key={benefit.id}
              className="flex flex-col items-center text-center"
            >
              <div
                className="
                  mb-3
                  flex
                  h-14
                  w-14
                  items-center
                  justify-center
                  rounded-full
                  transition-all
                  duration-300
                  hover:scale-105
                  hover:shadow-md
                  sm:h-16
                  sm:w-16
                  md:h-20
                  md:w-20
                "
                style={{
                  backgroundColor: "var(--site-secondary)",
                  color: "var(--site-accent)",
                  borderRadius: "50%",
                }}
              >
                <Icon className="h-6 w-6 md:h-8 md:w-8" />
              </div>

              <h3
                className="text-xs font-bold sm:text-sm md:text-base"
                style={{ color: "var(--site-primary)" }}
              >
                {benefit.title}
              </h3>

              <p
                className="mt-1 text-[10px] sm:text-xs md:text-sm"
                style={{ color: "var(--site-text)", opacity: 0.75 }}
              >
                {benefit.description}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default Benefits;
