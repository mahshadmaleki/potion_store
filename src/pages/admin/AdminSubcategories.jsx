
import { useEffect, useState } from "react";
import {
  FiPlus,
  FiSearch,
  FiEdit2,
  FiPower,
  FiTag,
  FiX,
  FiLayers,
  FiCheckCircle,
} from "react-icons/fi";

const API = "http://localhost:5000/api";

export default function AdminSubcategories() {
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    slug: "",
    category_id: "",
  });

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
  };

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [categoriesResponse, subcategoriesResponse] =
        await Promise.all([
          fetch(`${API}/admin/categories`, { headers }),
          fetch(`${API}/admin/subcategories`, { headers }),
        ]);

      const categoriesData = await categoriesResponse.json();
      const subcategoriesData = await subcategoriesResponse.json();

      if (!categoriesResponse.ok) {
        throw new Error(
          categoriesData.message || "دریافت دسته‌بندی‌ها ناموفق بود"
        );
      }

      if (!subcategoriesResponse.ok) {
        throw new Error(
          subcategoriesData.message || "دریافت زیردسته‌ها ناموفق بود"
        );
      }

      setCategories(
        Array.isArray(categoriesData)
          ? categoriesData
          : categoriesData.categories || []
      );

      setSubcategories(
        Array.isArray(subcategoriesData)
          ? subcategoriesData
          : subcategoriesData.subcategories || []
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function resetForm() {
    setForm({
      name: "",
      slug: "",
      category_id: "",
    });
    setEditingId(null);
    setShowForm(false);
  }

  function editSubcategory(item) {
    setEditingId(item.id);
    setForm({
      name: item.name || "",
      slug: item.slug || "",
      category_id: String(item.category_id || ""),
    });
    setShowForm(true);
  }

  async function saveSubcategory(e) {
    e.preventDefault();

    if (!form.name.trim() || !form.slug.trim() || !form.category_id) {
      setError("نام، شناسه انگلیسی و دسته‌بندی اصلی الزامی هستند.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const url = editingId
        ? `${API}/subcategories/${editingId}`
        : `${API}/subcategories`;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers,
        body: JSON.stringify({
          name: form.name.trim(),
          slug: form.slug.trim(),
          category_id: Number(form.category_id),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "ذخیره زیردسته ناموفق بود");
      }

      resetForm();
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleSubcategory(item) {
    const action = item.is_active ? "غیرفعال" : "فعال";

    if (!window.confirm(`زیردسته «${item.name}» ${action} شود؟`)) {
      return;
    }

    try {
      setError("");

      const response = await fetch(
        item.is_active
          ? `${API}/subcategories/${item.id}`
          : `${API}/subcategories/${item.id}/activate`,
        {
          method: item.is_active ? "DELETE" : "PATCH",
          headers,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "تغییر وضعیت ناموفق بود");
      }

      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  const filteredSubcategories = subcategories.filter((item) =>
    `${item.name} ${item.slug} ${item.category_name || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const activeCount = subcategories.filter(
    (item) => item.is_active
  ).length;

  const inactiveCount = subcategories.length - activeCount;

  const activeCategories = categories.filter(
    (item) => item.is_active
  );

  return (
    <div dir="rtl" className="space-y-7 pb-10">

      {/* عنوان صفحه */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-[#b77d94]">
            <FiLayers />
            <span>مدیریت فروشگاه / زیردسته‌ها</span>
          </div>

          <h1 className="text-2xl font-black text-[#633c4c]">
            مدیریت زیردسته‌ها
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            زیردسته‌های هر دسته‌بندی اصلی را مدیریت کن.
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
          افزودن زیردسته
        </button>
      </div>

      {/* خطا */}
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
              <p className="text-sm text-gray-500">کل زیردسته‌ها</p>
              <p className="mt-2 text-3xl font-black text-[#704355]">
                {subcategories.length}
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
              <p className="text-sm text-gray-500">زیردسته‌های فعال</p>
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
              <p className="text-sm text-gray-500">زیردسته‌های غیرفعال</p>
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

      {/* فرم */}
      {showForm && (
        <div className="overflow-hidden rounded-2xl border border-[#efd9e2] bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-[#f4e5eb] bg-[#fff7fa] p-5">
            <div>
              <h2 className="font-black text-[#704355]">
                {editingId ? "ویرایش زیردسته" : "زیردسته جدید"}
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                دسته‌بندی اصلی و اطلاعات زیردسته را وارد کن.
              </p>
            </div>

            <button
              onClick={resetForm}
              className="rounded-lg p-2 text-gray-500 hover:bg-white"
            >
              <FiX size={21} />
            </button>
          </div>

          <form onSubmit={saveSubcategory} className="space-y-5 p-5">
            <div className="grid gap-5 md:grid-cols-2">

              <div>
                <label className="mb-2 block text-sm font-bold text-[#704355]">
                  نام زیردسته *
                </label>
                <input
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="مثلاً لباس خواب ساتن"
                  className="w-full rounded-xl border border-[#eadde2] bg-[#fffdfd] p-3 outline-none focus:border-[#bd7892] focus:ring-2 focus:ring-pink-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-[#704355]">
                  شناسه انگلیسی *
                </label>
                <input
                  dir="ltr"
                  value={form.slug}
                  onChange={(e) =>
                    setForm({ ...form, slug: e.target.value })
                  }
                  placeholder="satin-nightwear"
                  className="w-full rounded-xl border border-[#eadde2] bg-[#fffdfd] p-3 text-left outline-none focus:border-[#bd7892] focus:ring-2 focus:ring-pink-100"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-bold text-[#704355]">
                  دسته‌بندی اصلی *
                </label>
                <select
                  value={form.category_id}
                  onChange={(e) =>
                    setForm({ ...form, category_id: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#eadde2] bg-[#fffdfd] p-3 outline-none focus:border-[#bd7892]"
                >
                  <option value="">انتخاب دسته‌بندی اصلی</option>
                  {activeCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>

                {activeCategories.length === 0 && (
                  <p className="mt-2 text-xs text-red-500">
                    ابتدا باید حداقل یک دسته‌بندی اصلی فعال داشته باشی.
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 border-t border-[#f4e5eb] pt-5">
              <button
                type="submit"
                disabled={saving || activeCategories.length === 0}
                className="rounded-xl bg-[#b96f8c] px-7 py-3 font-bold text-white transition hover:bg-[#a65d7a] disabled:opacity-50"
              >
                {saving
                  ? "در حال ذخیره..."
                  : editingId
                    ? "ذخیره تغییرات"
                    : "ثبت زیردسته"}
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

      {/* فهرست */}
      <div className="overflow-hidden rounded-2xl border border-[#f0dce3] bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#f3e5ea] p-5">
          <div>
            <h2 className="font-black text-[#704355]">
              فهرست زیردسته‌ها
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              مشاهده و مدیریت زیردسته‌های فروشگاه
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <FiSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجوی زیردسته..."
              className="w-full rounded-xl border border-[#eadde2] bg-[#fffafa] py-3 pr-10 pl-3 text-sm outline-none focus:border-[#bd7892]"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-gray-500">
            در حال دریافت اطلاعات...
          </div>
        ) : filteredSubcategories.length === 0 ? (
          <div className="p-12 text-center">
            <FiLayers className="mx-auto mb-3 text-4xl text-[#d8a9ba]" />
            <p className="font-bold text-[#704355]">
              زیردسته‌ای پیدا نشد.
            </p>
            <p className="mt-2 text-sm text-gray-500">
              می‌توانی یک زیردسته جدید اضافه کنی.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-[#fff7fa] text-[#704355]">
                <tr>
                  <th className="whitespace-nowrap p-4">نام زیردسته</th>
                  <th className="whitespace-nowrap p-4">دسته‌بندی اصلی</th>
                  <th className="whitespace-nowrap p-4">شناسه</th>
                  <th className="whitespace-nowrap p-4">وضعیت</th>
                  <th className="whitespace-nowrap p-4">عملیات</th>
                </tr>
              </thead>

              <tbody>
                {filteredSubcategories.map((item) => (
                  <tr
                    key={item.id}
                    className="border-t border-[#f5edf0] transition hover:bg-[#fffafb]"
                  >
                    <td className="p-4 font-bold text-[#704355]">
                      {item.name}
                    </td>

                    <td className="p-4">
                      <span className="rounded-lg bg-[#fff0f5] px-3 py-1.5 text-xs font-bold text-[#a65d7a]">
                        {item.category_name || "—"}
                      </span>
                    </td>

                    <td className="p-4 text-gray-500" dir="ltr">
                      {item.slug}
                    </td>

                    <td className="p-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
                          item.is_active
                            ? "bg-green-50 text-green-700"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            item.is_active ? "bg-green-500" : "bg-gray-400"
                          }`}
                        />
                        {item.is_active ? "فعال" : "غیرفعال"}
                      </span>
                    </td>

                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => editSubcategory(item)}
                          className="flex items-center gap-1.5 rounded-lg bg-[#fff0f5] px-3 py-2 font-bold text-[#a65d7a] transition hover:bg-[#f8e0e9]"
                        >
                          <FiEdit2 size={15} />
                          ویرایش
                        </button>

                        <button
                          onClick={() => toggleSubcategory(item)}
                          className="flex items-center gap-1.5 rounded-lg bg-gray-100 px-3 py-2 font-bold text-gray-600 transition hover:bg-gray-200"
                        >
                          <FiPower size={15} />
                          {item.is_active ? "غیرفعال" : "فعال"}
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
