
import { useEffect, useState } from "react";
import {
  FiPackage,
  FiSearch,
  FiSave,
  FiAlertCircle,
  FiCheckCircle,
  FiRefreshCw,
} from "react-icons/fi";

const API = "http://localhost:5000/api";

function parseImages(images) {
  if (Array.isArray(images)) return images;

  if (typeof images === "string") {
    try {
      const parsed = JSON.parse(images);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return images ? [images] : [];
    }
  }

  return [];
}

export default function AdminInventory() {
  const [products, setProducts] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const token = localStorage.getItem("adminToken");

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };

  async function loadProducts() {
    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API}/products?page=1&limit=100&sort=newest`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "دریافت محصولات ناموفق بود");
      }

      const list = Array.isArray(data)
        ? data
        : data.products || data.data || [];

      setProducts(list);

      const initialDrafts = {};

      list.forEach((product) => {
        if (product.variants?.length) {
          product.variants.forEach((variant) => {
            initialDrafts[`${product.id}-${variant.id}`] = variant.stock;
          });
        } else {
          initialDrafts[`${product.id}-base`] = product.stock ?? 0;
        }
      });

      setDrafts(initialDrafts);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  function changeStock(key, value) {
    setDrafts((prev) => ({
      ...prev,
      [key]: value,
    }));
  }

  async function saveStock(product, variant = null) {
    const key = variant
      ? `${product.id}-${variant.id}`
      : `${product.id}-base`;

    const newStock = Number(drafts[key]);

    if (
      drafts[key] === "" ||
      !Number.isInteger(newStock) ||
      newStock < 0
    ) {
      setError("موجودی باید یک عدد صحیح و صفر یا بیشتر باشد.");
      return;
    }

    try {
      setSavingKey(key);
      setError("");
      setSuccess("");

      const variants = (product.variants || []).map((item) => ({
        id: item.id,
        color: item.color,
        size: item.size,
        stock:
          variant && item.id === variant.id
            ? newStock
            : Number(item.stock),
      }));

      const body = {
        name: product.name,
        description: product.description || "",
        price: product.price,
        category: product.category || null,
        subcategory_id: product.subcategory_id || null,
        images: parseImages(product.images),
        stock: variants.length
          ? variants.reduce((sum, item) => sum + item.stock, 0)
          : newStock,
        variants,
      };

      const response = await fetch(`${API}/products/${product.id}`, {
        method: "PUT",
        headers,
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "ذخیره موجودی ناموفق بود");
      }

      setSuccess(`موجودی «${product.name}» با موفقیت ذخیره شد.`);
      await loadProducts();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingKey(null);
    }
  }

  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name
      ?.toLowerCase()
      .includes(search.toLowerCase());

    const stock = Number(product.stock || 0);

    const matchesFilter =
      filter === "all" ||
      (filter === "low" && stock > 0 && stock <= 3) ||
      (filter === "empty" && stock === 0);

    return matchesSearch && matchesFilter;
  });

  const totalStock = products.reduce(
    (sum, product) => sum + Number(product.stock || 0),
    0
  );

  const lowStockCount = products.filter(
    (product) =>
      Number(product.stock) > 0 && Number(product.stock) <= 3
  ).length;

  const emptyCount = products.filter(
    (product) => Number(product.stock) === 0
  ).length;

  return (
    <div dir="rtl" className="space-y-7 pb-10">

      {/* عنوان */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-[#b77d94]">
            <FiPackage />
            <span>مدیریت فروشگاه / موجودی انبار</span>
          </div>

          <h1 className="text-2xl font-black text-[#633c4c]">
            مدیریت موجودی انبار
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            موجودی محصولات و هر رنگ و سایز را جداگانه مدیریت کن.
          </p>
        </div>

        <button
          onClick={loadProducts}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-[#efd9e2] bg-white px-5 py-3 font-bold text-[#a65d7a] transition hover:bg-[#fff7fa] disabled:opacity-50"
        >
          <FiRefreshCw />
          بروزرسانی
        </button>
      </div>

      {/* پیام‌ها */}
      {error && (
        <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-green-100 bg-green-50 p-4 text-sm text-green-700">
          <FiCheckCircle />
          {success}
        </div>
      )}

      {/* آمار */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#f1dfe6] bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">مجموع موجودی انبار</p>
          <p className="mt-2 text-3xl font-black text-[#704355]">
            {totalStock.toLocaleString("fa-IR")}
            <span className="mr-2 text-sm font-normal text-gray-500">
              عدد
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-[#f1dfe6] bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">محصولات کم‌موجود</p>
          <p className="mt-2 text-3xl font-black text-amber-600">
            {lowStockCount.toLocaleString("fa-IR")}
          </p>
        </div>

        <div className="rounded-2xl border border-[#f1dfe6] bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">محصولات ناموجود</p>
          <p className="mt-2 text-3xl font-black text-red-600">
            {emptyCount.toLocaleString("fa-IR")}
          </p>
        </div>
      </div>

      {/* جستجو و فیلتر */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#f0dce3] bg-white p-5 shadow-sm">
        <div className="relative min-w-[220px] flex-1">
          <FiSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجوی نام محصول..."
            className="w-full rounded-xl border border-[#eadde2] bg-[#fffafa] py-3 pr-10 pl-3 text-sm outline-none focus:border-[#bd7892]"
          />
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-xl border border-[#eadde2] bg-white p-3 text-sm outline-none focus:border-[#bd7892]"
        >
          <option value="all">همه محصولات</option>
          <option value="low">موجودی کم</option>
          <option value="empty">ناموجود</option>
        </select>
      </div>

      {/* فهرست */}
      <div className="space-y-4">
        {loading ? (
          <div className="rounded-2xl border bg-white p-12 text-center text-gray-500">
            در حال دریافت محصولات...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-2xl border bg-white p-12 text-center text-gray-500">
            محصولی برای نمایش پیدا نشد.
          </div>
        ) : (
          filteredProducts.map((product) => (
            <div
              key={product.id}
              className="overflow-hidden rounded-2xl border border-[#f0dce3] bg-white shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f4e8ed] bg-[#fff8fb] p-5">
                <div>
                  <h2 className="font-black text-[#704355]">
                    {product.name}
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    شناسه محصول: {product.id}
                  </p>
                </div>

                <div className="rounded-xl bg-[#fff0f5] px-4 py-2 text-sm font-bold text-[#a65d7a]">
                  موجودی کل: {Number(product.stock || 0).toLocaleString("fa-IR")}
                </div>
              </div>

              {product.variants?.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-sm">
                    <thead className="bg-white text-[#704355]">
                      <tr>
                        <th className="p-4">رنگ</th>
                        <th className="p-4">سایز</th>
                        <th className="p-4">موجودی فعلی</th>
                        <th className="p-4">موجودی جدید</th>
                        <th className="p-4">وضعیت</th>
                        <th className="p-4">عملیات</th>
                      </tr>
                    </thead>

                    <tbody>
                      {product.variants.map((variant) => {
                        const key = `${product.id}-${variant.id}`;
                        const value = drafts[key] ?? variant.stock;
                        const changed = Number(value) !== Number(variant.stock);
                        const isSaving = savingKey === key;

                        return (
                          <tr
                            key={variant.id}
                            className="border-t border-[#f5edf0]"
                          >
                            <td className="p-4 font-bold text-[#704355]">
                              {variant.color}
                            </td>

                            <td className="p-4 text-gray-600">
                              {variant.size}
                            </td>

                            <td className="p-4 text-gray-600">
                              {Number(variant.stock).toLocaleString("fa-IR")}
                            </td>

                            <td className="p-4">
                              <input
                                type="number"
                                min="0"
                                step="1"
                                value={value}
                                onChange={(e) =>
                                  changeStock(key, e.target.value)
                                }
                                className="w-24 rounded-lg border border-[#eadde2] p-2 text-center outline-none focus:border-[#bd7892]"
                              />
                            </td>

                            <td className="p-4">
                              {Number(value) === 0 ? (
                                <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-600">
                                  ناموجود
                                </span>
                              ) : Number(value) <= 3 ? (
                                <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                                  موجودی کم
                                </span>
                              ) : (
                                <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700">
                                  موجود
                                </span>
                              )}
                            </td>

                            <td className="p-4">
                              <button
                                onClick={() => saveStock(product, variant)}
                                disabled={!changed || isSaving}
                                className="flex items-center gap-2 rounded-lg bg-[#b96f8c] px-3 py-2 font-bold text-white transition hover:bg-[#a65d7a] disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <FiSave size={15} />
                                {isSaving ? "در حال ذخیره" : "ذخیره"}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div>
                    <p className="text-sm font-bold text-[#704355]">
                      این محصول تنوع رنگ و سایز ندارد.
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      موجودی مستقیم محصول را تغییر بده.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={drafts[`${product.id}-base`] ?? product.stock}
                      onChange={(e) =>
                        changeStock(`${product.id}-base`, e.target.value)
                      }
                      className="w-24 rounded-lg border border-[#eadde2] p-2 text-center outline-none focus:border-[#bd7892]"
                    />

                    <button
                      onClick={() => saveStock(product)}
                      disabled={
                        savingKey === `${product.id}-base` ||
                        Number(drafts[`${product.id}-base`]) === Number(product.stock)
                      }
                      className="flex items-center gap-2 rounded-lg bg-[#b96f8c] px-4 py-2 font-bold text-white transition hover:bg-[#a65d7a] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <FiSave size={15} />
                      {savingKey === `${product.id}-base`
                        ? "در حال ذخیره"
                        : "ذخیره موجودی"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-[#f0dce3] bg-[#fff8fb] p-4 text-sm text-[#805267]">
        <FiAlertCircle className="mt-0.5 shrink-0" />
        <p>
          موجودی هر رنگ و سایز جداگانه ذخیره می‌شود و موجودی کل محصول
          به‌صورت خودکار از مجموع تنوع‌ها محاسبه خواهد شد.
        </p>
      </div>
    </div>
  );
}
