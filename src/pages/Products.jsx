
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FiSliders } from "react-icons/fi";

import { getProducts } from "../services/productsApi";
import ProductCard from "../components/ProductCard";


const API_URL = "http://localhost:5000/api";

function Products() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [error, setError] = useState("");
  const [categoriesError, setCategoriesError] = useState("");

  const [showFilters, setShowFilters] = useState(false);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  const activeCategory = searchParams.get("category") || "all";
  const activeSubcategory = searchParams.get("subcategory") || "";
  const sortType = searchParams.get("sort") || "newest";
  const searchQuery = searchParams.get("search") || "";
  const activeCampaignId = searchParams.get("campaign_id") || "";

  // دریافت محصولات

  // دریافت و به‌روزرسانی خودکار محصولات
  useEffect(() => {
    let isMounted = true;

    async function loadProducts() {
      try {
        const data = await getProducts();

        if (isMounted) {
          setProducts(Array.isArray(data) ? data : []);
          setError("");
        }
      } catch (err) {
        if (isMounted) {
          setError(
            "دریافت محصولات ناموفق بود. اتصال بک‌اند و دیتابیس را بررسی کن."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadProducts();

    const interval = setInterval(loadProducts, 5000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);


  // دریافت دسته‌بندی‌های اصلی
 
  // دریافت و به‌روزرسانی خودکار دسته‌بندی‌های اصلی
  useEffect(() => {
    let isMounted = true;

    async function loadCategories() {
      try {
        const response = await fetch(`${API_URL}/categories`);

        if (!response.ok) {
          throw new Error("دریافت دسته‌بندی‌ها ناموفق بود.");
        }

        const data = await response.json();

        const categoriesList = Array.isArray(data)
          ? data
          : Array.isArray(data.categories)
            ? data.categories
            : Array.isArray(data.data)
              ? data.data
              : [];

        if (isMounted) {
          setCategories(categoriesList);
          setCategoriesError("");
        }
      } catch (err) {
        if (isMounted) {
          setCategoriesError(
            "دریافت دسته‌بندی‌ها ناموفق بود. سرور بک‌اند را بررسی کن."
          );
        }
      } finally {
        if (isMounted) {
          setCategoriesLoading(false);
        }
      }
    }

    loadCategories();

    const interval = setInterval(loadCategories, 5000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);


  // دریافت اطلاعات جشنواره
  const activeCampaign = useMemo(() => {
    if (!activeCampaignId) return null;

    const campaignProduct = products.find(
      (item) =>
        String(item.campaign_id) === String(activeCampaignId)
    );

    return campaignProduct
      ? {
          id: activeCampaignId,
          title: campaignProduct.campaign_title || "جشنواره تخفیف",
        }
      : {
          id: activeCampaignId,
          title: "جشنواره تخفیف",
        };
  }, [products, activeCampaignId]);

  // تغییر پارامترهای آدرس
  function updateQueryParam(key, value) {
    const params = new URLSearchParams(searchParams);

    if (!value || (key === "category" && value === "all")) {
      params.delete(key);
    } else {
      params.set(key, value);
    }

    if (key === "category") {
      params.delete("subcategory");
    }

    if (key === "subcategory") {
      params.delete("category");
    }

    setSearchParams(params);
  }

  // فیلتر محصولات
  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase("fa");
    const min = minPrice === "" ? null : Number(minPrice);
    const max = maxPrice === "" ? null : Number(maxPrice);

    return products.filter((item) => {
      const name = String(item.productName ?? item.name ?? "")
        .toLocaleLowerCase("fa");

      const matchesSearch = !query || name.includes(query);

      const matchesCampaign =
        !activeCampaignId ||
        String(item.campaign_id) === String(activeCampaignId);

      const productCategorySlug = String(
        item.category_slug ?? ""
      );

      const productCategory = String(item.category ?? "");

      const matchesCategory =
        activeCategory === "all" ||
        productCategorySlug === activeCategory ||
        productCategory === activeCategory;

      const productSubcategorySlug = String(
        item.subcategory_slug ?? ""
      );

      const matchesSubcategory =
        !activeSubcategory ||
        productSubcategorySlug === activeSubcategory;

      const price = Number(item.priceValue ?? item.price ?? 0);

      const matchesMinPrice = min === null || price >= min;
      const matchesMaxPrice = max === null || price <= max;

      return (
        matchesSearch &&
        matchesCampaign &&
        matchesCategory &&
        matchesSubcategory &&
        matchesMinPrice &&
        matchesMaxPrice
      );
    });
  }, [
    products,
    searchQuery,
    activeCampaignId,
    activeCategory,
    activeSubcategory,
    minPrice,
    maxPrice,
  ]);

  // مرتب‌سازی محصولات
  const sortedProducts = useMemo(() => {
    return [...filteredProducts].sort((a, b) => {
      const priceA = Number(a.priceValue ?? a.price ?? 0);
      const priceB = Number(b.priceValue ?? b.price ?? 0);

      if (sortType === "cheap") return priceA - priceB;
      if (sortType === "expensive") return priceB - priceA;

      if (sortType === "bestsellers") {
        return (b.soldCount || 0) - (a.soldCount || 0);
      }

      return (
        new Date(b.createdAt || "2000-01-01").getTime() -
        new Date(a.createdAt || "2000-01-01").getTime()
      );
    });
  }, [filteredProducts, sortType]);

  const categoryButtonClass = (category) => `
    shrink-0 rounded-full px-5 py-2 text-[11px] font-medium
    transition-all sm:text-xs
    ${
      activeCategory === category && !activeSubcategory
        ? "bg-[#C98F92] text-white"
        : "border border-[#E9DAD5] bg-white text-[#857676]"
    }
  `;

  function clearFilters() {
    setMinPrice("");
    setMaxPrice("");
    setShowFilters(false);
    setSearchParams({});
  }

  function removeCampaignFilter() {
    const params = new URLSearchParams(searchParams);
    params.delete("campaign_id");
    setSearchParams(params);
  }

  return (
    <section
      dir="rtl"
      className="w-full px-4 py-8 sm:px-6 sm:py-10 md:px-10 md:py-14 lg:px-14 lg:py-16 xl:px-20 xl:py-20"
    >
      <div className="mb-8 text-center md:mb-10 lg:mb-12">
        <p className="mb-1 text-[9px] tracking-[0.2em] text-[#C98F92] sm:text-[10px]">
          POSHEN STORE
        </p>

        <h1 className="text-xl font-bold text-[#3B3030] sm:text-2xl md:text-3xl">
          {activeCampaign ? activeCampaign.title : "فروشگاه"}
        </h1>

        <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-[#857676] sm:text-sm">
          {activeCampaign
            ? "محصولات منتخب این جشنواره را مشاهده کن."
            : "مجموعه‌ای از لباس‌های خواب و اکسسوری‌های زنانه Poshen"}
        </p>
      </div>

      {activeCampaign && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F9E9E8] px-4 py-3">
          <p className="text-sm font-medium text-[#3B3030]">
            در حال مشاهده محصولات جشنواره
          </p>

          <button
            type="button"
            onClick={removeCampaignFilter}
            className="text-xs text-[#A9686C] underline"
          >
            مشاهده همه محصولات
          </button>
        </div>
      )}

      {searchQuery && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F9E9E8] px-4 py-3">
          <p className="text-sm text-[#3B3030]">
            نتایج جست‌وجو برای:{" "}
            <span className="font-semibold">{searchQuery}</span>
          </p>

          <button
            type="button"
            onClick={() => updateQueryParam("search", "")}
            className="text-xs text-[#A9686C] underline"
          >
            پاک کردن جست‌وجو
          </button>
        </div>
      )}

      {/* دسته‌بندی‌های اصلی */}
      {!activeCampaign && (
        <>
          <div className="mb-6 flex gap-2 overflow-x-auto pb-2 md:mb-8 md:justify-center">
            <button
              type="button"
              onClick={() => updateQueryParam("category", "all")}
              className={categoryButtonClass("all")}
            >
              همه محصولات
            </button>

            {categoriesLoading && (
              <span className="py-2 text-xs text-[#857676]">
                در حال دریافت دسته‌بندی‌ها...
              </span>
            )}

            {!categoriesLoading &&
              categories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  onClick={() =>
                    updateQueryParam("category", category.slug)
                  }
                  className={categoryButtonClass(category.slug)}
                >
                  {category.name}
                </button>
              ))}
          </div>

          {categoriesError && (
            <p className="mb-4 text-center text-xs text-red-600">
              {categoriesError}
            </p>
          )}
        </>
      )}

      {activeSubcategory && (
        <div className="mb-5 flex items-center justify-between rounded-xl bg-[#F9E9E8] px-4 py-3">
          <span className="text-sm text-[#3B3030]">
            فیلتر زیر‌دسته فعال است
          </span>

          <button
            type="button"
            onClick={() => updateQueryParam("subcategory", "")}
            className="text-xs text-[#A9686C] underline"
          >
            حذف فیلتر زیر‌دسته
          </button>
        </div>
      )}

      <div className="mb-6 flex items-center justify-between border-y border-[#E9DAD5] py-4 md:mb-8">
        <button
          type="button"
          onClick={() => setShowFilters((prev) => !prev)}
          aria-expanded={showFilters}
          className="flex items-center gap-1.5 text-[11px] font-medium text-[#3B3030] sm:text-xs"
        >
          <FiSliders className="h-4 w-4" />
          فیلتر قیمت
          <span>{showFilters ? "−" : "+"}</span>
        </button>

        <div className="flex items-center gap-2">
          <label
            htmlFor="sort-products"
            className="text-[11px] text-[#857676] sm:text-xs"
          >
            مرتب‌سازی:
          </label>

          <select
            id="sort-products"
            value={sortType}
            onChange={(e) => updateQueryParam("sort", e.target.value)}
            className="cursor-pointer bg-transparent text-[11px] font-medium text-[#3B3030] outline-none sm:text-xs"
          >
            <option value="newest">جدیدترین</option>
            <option value="cheap">ارزان‌ترین</option>
            <option value="expensive">گران‌ترین</option>
            <option value="bestsellers">پرفروش‌ترین</option>
          </select>
        </div>
      </div>

      {showFilters && (
        <div className="mb-6 rounded-2xl border border-[#E9DAD5] bg-white p-4 sm:p-6">
          <h2 className="mb-4 text-sm font-semibold text-[#3B3030]">
            محدوده قیمت (تومان)
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="min-price"
                className="mb-2 block text-xs text-[#857676]"
              >
                حداقل قیمت
              </label>

              <input
                id="min-price"
                type="number"
                min="0"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="مثلاً ۵۰۰۰۰۰"
                className="w-full rounded-xl border border-[#E9DAD5] px-3 py-3 text-sm outline-none focus:border-[#C98F92]"
              />
            </div>

            <div>
              <label
                htmlFor="max-price"
                className="mb-2 block text-xs text-[#857676]"
              >
                حداکثر قیمت
              </label>

              <input
                id="max-price"
                type="number"
                min="0"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="مثلاً ۱۵۰۰۰۰۰"
                className="w-full rounded-xl border border-[#E9DAD5] px-3 py-3 text-sm outline-none focus:border-[#C98F92]"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setShowFilters(false)}
              className="rounded-full bg-[#C98F92] px-5 py-2.5 text-xs font-medium text-white transition hover:bg-[#A9686C]"
            >
              نمایش نتایج
            </button>

            <button
              type="button"
              onClick={() => {
                setMinPrice("");
                setMaxPrice("");
              }}
              className="rounded-full border border-[#E9DAD5] px-5 py-2.5 text-xs text-[#857676]"
            >
              پاک کردن قیمت
            </button>
          </div>
        </div>
      )}

      {loading && (
        <p className="py-16 text-center text-sm text-[#857676]">
          در حال دریافت محصولات...
        </p>
      )}

      {!loading && error && (
        <div className="py-12 text-center">
          <p className="mb-4 text-sm text-red-600">{error}</p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-full bg-[#C98F92] px-5 py-2.5 text-sm text-white transition hover:bg-[#A9686C]"
          >
            تلاش دوباره
          </button>
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="mb-5 text-right">
            <p className="text-[11px] text-[#857676] sm:text-xs">
              {sortedProducts.length} محصول
            </p>
          </div>

          {sortedProducts.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-8 md:grid-cols-3 md:gap-x-6 md:gap-y-10 lg:grid-cols-4 lg:gap-x-8 xl:gap-x-10 xl:gap-y-12">
              {sortedProducts.map((item) => (
                <ProductCard key={item.id} item={item} />
              ))}
            </div>
          ) : (
            <div className="py-16 text-center">
              <p className="mb-2 text-base font-medium text-[#3B3030]">
                محصولی پیدا نشد!
              </p>

              <p className="mb-5 text-sm text-[#857676]">
                محدوده قیمت، عبارت جست‌وجو یا دسته‌بندی را تغییر بده.
              </p>

              <button
                type="button"
                onClick={clearFilters}
                className="rounded-full bg-[#C98F92] px-5 py-2.5 text-sm text-white transition hover:bg-[#A9686C]"
              >
                نمایش همه محصولات
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default Products;
