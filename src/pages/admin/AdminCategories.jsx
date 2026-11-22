
import { useEffect, useState } from "react";
import {
  FiPlus,
  FiSearch,
  FiEdit2,
  FiPower,
  FiTag,
  FiX,
  FiImage,
  FiCheckCircle,
  FiLayers,
} from "react-icons/fi";

const API = "http://localhost:5000/api";

export default function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    name: "",
    slug: "",
    description: "",
    image_url: "",
  });

  const token = localStorage.getItem("adminToken");

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };

  async function loadCategories() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API}/admin/categories`, { headers });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "دریافت دسته‌بندی‌ها ناموفق بود");
      }

      setCategories(Array.isArray(data) ? data : data.categories || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCategories();
  }, []);

  function resetForm() {
    setForm({
      name: "",
      slug: "",
      description: "",
      image_url: "",
    });
    setEditingId(null);
    setShowForm(false);
  }

  function editCategory(category) {
    setEditingId(category.id);
    setForm({
      name: category.name || "",
      slug: category.slug || "",
      description: category.description || "",
      image_url: category.image_url || "",
    });
    setShowForm(true);
  }

  async function saveCategory(e) {
    e.preventDefault();

    if (!form.name.trim() || !form.slug.trim()) {
      setError("نام و شناسه انگلیسی دسته‌بندی الزامی است.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const url = editingId
        ? `${API}/categories/${editingId}`
        : `${API}/categories`;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers,
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "ذخیره دسته‌بندی ناموفق بود");
      }

      resetForm();
      await loadCategories();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleCategory(category) {
    const action = category.is_active ? "غیرفعال" : "فعال";

    if (!window.confirm(`دسته‌بندی «${category.name}» ${action} شود؟`)) {
      return;
    }

    try {
      setError("");

      const response = await fetch(
        category.is_active
          ? `${API}/categories/${category.id}`
          : `${API}/categories/${category.id}/activate`,
        {
          method: category.is_active ? "DELETE" : "PATCH",
          headers,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "تغییر وضعیت ناموفق بود");
      }

      await loadCategories();
    } catch (err) {
      setError(err.message);
    }
  }

  const filteredCategories = categories.filter((category) =>
    `${category.name} ${category.slug}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const activeCount = categories.filter((item) => item.is_active).length;
  const inactiveCount = categories.length - activeCount;

  return (
    <div dir="rtl" className="space-y-7 pb-10">

      {/* عنوان صفحه */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-[#b77d94]">
            <FiLayers />
            <span>مدیریت فروشگاه / دسته‌بندی‌ها</span>
          </div>

          <h1 className="text-2xl font-black text-[#633c4c]">
            دسته‌بندی محصولات
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            دسته‌بندی‌های اصلی فروشگاه پشن را مدیریت کن.
          </p>
        </div>

        <button
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          className="flex items-center gap-2 rounded-xl bg-[#b96f8c] px-5 py-3 font-bold text-white shadow-md shadow-pink-100 transition hover:bg-[#a65d7a]"
        >
          <FiPlus size={19} />
          افزودن دسته‌بندی
        </button>
      </div>

      {/* پیام خطا */}
      {error && (
        <div className="flex items-center justify-between rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
          <span>{error}</span>
          <button onClick={() => setError("")}>
            <FiX size={18} />
          </button>
        </div>
      )}

      {/* آمار */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#f1dfe6] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">کل دسته‌بندی‌ها</p>
              <p className="mt-2 text-3xl font-black text-[#704355]">
                {categories.length}
              </p>
            </div>
            <div className="rounded-2xl bg-[#fff0f5] p-4 text-[#b96f8c]">
              <FiTag size={23} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#f1dfe6] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">دسته‌بندی‌های فعال</p>
              <p className="mt-2 text-3xl font-black text-green-700">
                {activeCount}
              </p>
            </div>
            <div className="rounded-2xl bg-green-50 p-4 text-green-600">
              <FiCheckCircle size={23} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#f1dfe6] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">دسته‌بندی‌های غیرفعال</p>
              <p className="mt-2 text-3xl font-black text-gray-600">
                {inactiveCount}
              </p>
            </div>
            <div className="rounded-2xl bg-gray-100 p-4 text-gray-500">
              <FiPower size={23} />
            </div>
          </div>
        </div>
      </div>

      {/* فرم افزودن و ویرایش */}
      {showForm && (
        <div className="overflow-hidden rounded-2xl border border-[#efd9e2] bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-[#f4e5eb] bg-[#fff7fa] p-5">
            <div>
              <h2 className="font-black text-[#704355]">
                {editingId ? "ویرایش دسته‌بندی" : "دسته‌بندی جدید"}
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                اطلاعات دسته‌بندی را وارد کن.
              </p>
            </div>

            <button
              onClick={resetForm}
              className="rounded-lg p-2 text-gray-500 hover:bg-white"
            >
              <FiX size={21} />
            </button>
          </div>

          <form onSubmit={saveCategory} className="space-y-5 p-5">
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-bold text-[#704355]">
                  نام دسته‌بندی *
                </label>
                <input
                  className="w-full rounded-xl border border-[#eadde2] bg-[#fffdfd] p-3 outline-none transition focus:border-[#bd7892] focus:ring-2 focus:ring-pink-100"
                  placeholder="مثلاً لباس خواب"
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-[#704355]">
                  شناسه انگلیسی *
                </label>
                <input
                  dir="ltr"
                  className="w-full rounded-xl border border-[#eadde2] bg-[#fffdfd] p-3 text-left outline-none transition focus:border-[#bd7892] focus:ring-2 focus:ring-pink-100"
                  placeholder="nightwear"
                  value={form.slug}
                  onChange={(e) =>
                    setForm({ ...form, slug: e.target.value })
                  }
                />
              </div>

              <div>
                <label className="mb-2 flex items-center gap-2 text-sm font-bold text-[#704355]">
                  <FiImage />
                  آدرس تصویر
                </label>
                <input
                  dir="ltr"
                  className="w-full rounded-xl border border-[#eadde2] bg-[#fffdfd] p-3 text-left outline-none transition focus:border-[#bd7892]"
                  placeholder="https://..."
                  value={form.image_url}
                  onChange={(e) =>
                    setForm({ ...form, image_url: e.target.value })
                  }
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-[#704355]">
                  توضیحات
                </label>
                <input
                  className="w-full rounded-xl border border-[#eadde2] bg-[#fffdfd] p-3 outline-none transition focus:border-[#bd7892]"
                  placeholder="توضیحات دسته‌بندی..."
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
              </div>
            </div>

            {form.image_url && (
              <div className="flex items-center gap-3">
                <img
                  src={form.image_url}
                  alt="پیش‌نمایش"
                  className="h-16 w-16 rounded-xl border border-[#eadde2] object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
                <span className="text-xs text-gray-500">
                  پیش‌نمایش تصویر دسته‌بندی
                </span>
              </div>
            )}

            <div className="flex flex-wrap gap-3 border-t border-[#f4e5eb] pt-5">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#b96f8c] px-7 py-3 font-bold text-white transition hover:bg-[#a65d7a] disabled:opacity-50"
              >
                {saving
                  ? "در حال ذخیره..."
                  : editingId
                    ? "ذخیره تغییرات"
                    : "ثبت دسته‌بندی"}
              </button>

              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-gray-200 px-6 py-3 font-bold text-gray-600 hover:bg-gray-50"
              >
                انصراف
              </button>
            </div>
          </form>
        </div>
      )}

      {/* فهرست دسته‌بندی‌ها */}
      <div className="overflow-hidden rounded-2xl border border-[#f0dce3] bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#f3e5ea] p-5">
          <div>
            <h2 className="font-black text-[#704355]">
              فهرست دسته‌بندی‌ها
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              مدیریت و ویرایش دسته‌بندی‌های فروشگاه
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <FiSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              className="w-full rounded-xl border border-[#eadde2] bg-[#fffafa] py-3 pr-10 pl-3 text-sm outline-none focus:border-[#bd7892]"
              placeholder="جستجوی دسته‌بندی..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-gray-500">
            در حال دریافت اطلاعات...
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="p-12 text-center">
            <FiTag className="mx-auto mb-3 text-4xl text-[#d8a9ba]" />
            <p className="font-bold text-[#704355]">
              دسته‌بندی‌ای پیدا نشد.
            </p>
            <p className="mt-2 text-sm text-gray-500">
              می‌توانی یک دسته‌بندی جدید اضافه کنی.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-[#fff7fa] text-[#704355]">
                <tr>
                  <th className="whitespace-nowrap p-4">دسته‌بندی</th>
                  <th className="whitespace-nowrap p-4">شناسه</th>
                  <th className="whitespace-nowrap p-4">وضعیت</th>
                  <th className="whitespace-nowrap p-4">عملیات</th>
                </tr>
              </thead>

              <tbody>
                {filteredCategories.map((category) => (
                  <tr
                    key={category.id}
                    className="border-t border-[#f5edf0] transition hover:bg-[#fffafb]"
                  >
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        {category.image_url ? (
                          <img
                            src={category.image_url}
                            alt={category.name}
                            className="h-11 w-11 rounded-xl border border-[#f0dce3] object-cover"
                          />
                        ) : (
                          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#fff0f5] text-[#b96f8c]">
                            <FiTag size={19} />
                          </div>
                        )}

                        <div>
                          <p className="font-bold text-[#704355]">
                            {category.name}
                          </p>
                          {category.description && (
                            <p className="mt-1 max-w-xs truncate text-xs text-gray-400">
                              {category.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="p-4 text-gray-500" dir="ltr">
                      {category.slug}
                    </td>

                    <td className="p-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
                          category.is_active
                            ? "bg-green-50 text-green-700"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${
                          category.is_active ? "bg-green-500" : "bg-gray-400"
                        }`} />
                        {category.is_active ? "فعال" : "غیرفعال"}
                      </span>
                    </td>

                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => editCategory(category)}
                          title="ویرایش"
                          className="flex items-center gap-1.5 rounded-lg bg-[#fff0f5] px-3 py-2 font-bold text-[#a65d7a] transition hover:bg-[#f8e0e9]"
                        >
                          <FiEdit2 size={15} />
                          ویرایش
                        </button>

                        <button
                          onClick={() => toggleCategory(category)}
                          title={category.is_active ? "غیرفعال کردن" : "فعال کردن"}
                          className="flex items-center gap-1.5 rounded-lg bg-gray-100 px-3 py-2 font-bold text-gray-600 transition hover:bg-gray-200"
                        >
                          <FiPower size={15} />
                          {category.is_active ? "غیرفعال" : "فعال"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
