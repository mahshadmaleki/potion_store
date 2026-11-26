
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";

const API = "http://localhost:5000/api";

function Category() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [settings, setSettings] = useState({
    circle_size: "medium",
    circle_gap: "medium",
  });

  useEffect(() => {
    async function loadData() {
      try {
        const [categoriesResponse, settingsResponse] = await Promise.all([
          fetch(`${API}/categories`),
          fetch(`${API}/homepage/category-settings`),
        ]);

        const categoriesData = await categoriesResponse.json();
        const settingsData = await settingsResponse.json();

        if (!categoriesResponse.ok) {
          throw new Error("دریافت دسته‌بندی‌ها ناموفق بود");
        }

        setCategories(categoriesData.categories || []);

        if (settingsResponse.ok && settingsData.settings) {
          setSettings(settingsData.settings);
        }
      } catch (error) {
        console.error("خطا در دریافت اطلاعات دسته‌بندی‌ها:", error);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const circleSizes = {
    small: "max-w-[75px]",
    medium: "max-w-[90px]",
    large: "max-w-[110px]",
  };

  const circleGaps = {
    small: "gap-2",
    medium: "gap-4",
    large: "gap-6",
  };

  const circleSize =
    circleSizes[settings.circle_size] || circleSizes.medium;

  const circleGap =
    circleGaps[settings.circle_gap] || circleGaps.medium;

  return (
    <section
      id="categories"
      className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"
      style={{
        backgroundColor: "var(--site-background)",
        fontFamily: "var(--site-font), sans-serif",
      }}
    >
      <div className="mb-7 flex items-center justify-between">
        <div>
          <h2
            className="text-xl font-black sm:text-2xl"
            style={{ color: "var(--site-primary)" }}
          >
            دسته‌بندی‌ها
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            محصولات مورد علاقه‌ات را پیدا کن
          </p>
        </div>

        <Link
          to="/products"
          className="flex items-center gap-2 text-sm font-bold transition hover:opacity-70"
          style={{ color: "var(--site-accent)" }}
        >
          مشاهده همه
          <FiArrowLeft />
        </Link>
      </div>

      {loading ? (
        <p className="py-8 text-center text-sm text-gray-500">
          در حال دریافت دسته‌بندی‌ها...
        </p>
      ) : categories.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-500">
          دسته‌بندی‌ای برای نمایش وجود ندارد.
        </p>
      ) : (
        <div
          className={`flex w-full flex-nowrap items-start justify-between ${circleGap}`}
        >
          {categories.map((item) => (
            <Link
              key={item.id}
              to={`/products?category=${encodeURIComponent(item.slug)}`}
              className="group flex min-w-0 flex-1 flex-col items-center text-center"
            >
              <div
                className={`mb-2 aspect-square w-full ${circleSize} overflow-hidden rounded-full`}
                style={{
                  backgroundColor: "var(--site-secondary)",
                  borderRadius: "50%",
                }}
              >
                {item.image_url && (
                  <img
                    src={
                      item.image_url.startsWith("http")
                        ? item.image_url
                        : `http://localhost:5000${item.image_url}`
                    }
                    alt={item.name}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                )}
              </div>

              <p
                className="w-full break-words text-sm font-bold transition group-hover:opacity-70"
                style={{ color: "var(--site-primary)" }}
              >
                {item.name}
              </p>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

export default Category;
