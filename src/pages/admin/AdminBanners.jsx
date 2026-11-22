
import { useEffect, useState } from "react";
import {
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiImage,
  FiUpload,
  FiEye,
  FiEyeOff,
  FiX,
  FiSave,
  FiRefreshCw,
} from "react-icons/fi";

const API = "http://localhost:5000";

const emptyForm = {
  image: "",
  title: "",
  subtitle: "",
  description: "",
  button_text: "مشاهده محصولات",
  button_link: "/products",
  sort_order: 0,
  is_active: true,
};

export default function AdminBanners() {
  const [banners, setBanners] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const token = localStorage.getItem("adminToken");

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };

  const inputClass =
    "w-full rounded-xl border border-[#eadde0] bg-white px-4 py-3 text-sm text-[#514047] outline-none focus:border-[#bd899b]";

  const loadBanners = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API}/api/admin/homepage/banners`,
        { headers }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "دریافت بنرها ناموفق بود");
      }

      setBanners(data.banners || []);
    } catch (err) {
      setError(err.message || "خطا در دریافت بنرها");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBanners();
  }, []);

  const updateField = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const openNewForm = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      sort_order: banners.length + 1,
    });
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const openEditForm = (banner) => {
    setEditingId(banner.id);
    setForm({
      image: banner.image || "",
      title: banner.title || "",
      subtitle: banner.subtitle || "",
      description: banner.description || "",
      button_text: banner.button_text || "",
      button_link: banner.button_link || "",
      sort_order: banner.sort_order ?? 0,
      is_active: banner.is_active,
    });
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const uploadImage = async (file) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("فقط فایل تصویری قابل انتخاب است");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("حجم تصویر نباید بیشتر از ۵ مگابایت باشد");
      return;
    }

    try {
      setUploading(true);
      setError("");
      setSuccess("");

      const body = new FormData();
      body.append("images", file);

      const response = await fetch(
        `${API}/api/admin/upload`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body,
        }
      );

      const data = await response.json();

      if (!response.ok || !data.images?.length) {
        throw new Error(data.message || "آپلود تصویر ناموفق بود");
      }

      updateField("image", data.images[0].url);
      setSuccess("تصویر با موفقیت آپلود شد");
    } catch (err) {
      setError(err.message || "خطا در آپلود تصویر");
    } finally {
      setUploading(false);
    }
  };

  const saveBanner = async (e) => {
    e.preventDefault();

    if (!form.image.trim()) {
      setError("لطفاً تصویر بنر را انتخاب کن");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const url = editingId
        ? `${API}/api/admin/homepage/banners/${editingId}`
        : `${API}/api/admin/homepage/banners`;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers,
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "ذخیره بنر ناموفق بود");
      }

      setSuccess(data.message || "بنر ذخیره شد");
      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);

      await loadBanners();
    } catch (err) {
      setError(err.message || "خطا در ذخیره بنر");
    } finally {
      setSaving(false);
    }
  };

  const toggleBanner = async (banner) => {
    try {
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API}/api/admin/homepage/banners/${banner.id}`,
        {
          method: "PUT",
          headers,
          body: JSON.stringify({
            ...banner,
            is_active: !banner.is_active,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "تغییر وضعیت بنر ناموفق بود");
      }

      setSuccess("وضعیت بنر تغییر کرد");
      await loadBanners();
    } catch (err) {
      setError(err.message || "خطا در تغییر وضعیت بنر");
    }
  };

  const deleteBanner = async (id) => {
    if (!window.confirm("از حذف این بنر مطمئنی؟")) return;

    try {
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API}/api/admin/homepage/banners/${id}`,
        {
          method: "DELETE",
          headers,
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "حذف بنر ناموفق بود");
      }

      setSuccess("بنر حذف شد");
      await loadBanners();
    } catch (err) {
      setError(err.message || "خطا در حذف بنر");
    }
  };

  return (
    <div dir="rtl" className="space-y-6 text-[#514047]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#59434d]">
            بنرهای صفحه اصلی
          </h1>
          <p className="mt-2 text-sm text-[#9b858e]">
            تصاویر و محتوای اسلایدر اصلی فروشگاه را مدیریت کن.
          </p>
        </div>

        <button
          onClick={openNewForm}
          className="flex items-center gap-2 rounded-xl bg-[#a9788b] px-5 py-3 text-sm text-white transition hover:bg-[#94677a]"
        >
          <FiPlus />
          افزودن بنر جدید
        </button>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
          <button onClick={() => setError("")}>
            <FiX />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center justify-between rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {success}
          <button onClick={() => setSuccess("")}>
            <FiX />
          </button>
        </div>
      )}

      <div className="rounded-2xl border border-[#f0e5e8] bg-white p-5">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-bold">فهرست بنرها</h2>

          <button
            onClick={loadBanners}
            className="flex items-center gap-2 text-sm text-[#927e86] hover:text-[#80596a]"
          >
            <FiRefreshCw />
            بروزرسانی
          </button>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-[#9b858e]">
            در حال دریافت بنرها...
          </div>
        ) : banners.length === 0 ? (
          <div className="py-16 text-center">
            <FiImage className="mx-auto mb-3 text-4xl text-[#c7aab5]" />
            <p className="text-sm text-[#9b858e]">
              هنوز بنری ثبت نشده است.
            </p>
            <button
              onClick={openNewForm}
              className="mt-4 text-sm font-semibold text-[#a9788b]"
            >
              افزودن اولین بنر
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {banners.map((banner) => (
              <div
                key={banner.id}
                className="flex flex-col gap-4 rounded-2xl border border-[#f0e5e8] p-4 lg:flex-row lg:items-center"
              >
                <div className="h-40 w-full overflow-hidden rounded-xl bg-[#fcf8f9] lg:h-28 lg:w-52 lg:shrink-0">
                  {banner.image ? (
                    <img
                      src={
                        banner.image.startsWith("http")
                          ? banner.image
                          : `${API}${banner.image}`
                      }
                      alt={banner.title || "بنر صفحه اصلی"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <FiImage className="text-3xl text-[#c7aab5]" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold">
                      {banner.title || "بدون عنوان"}
                    </h3>

                    <span
                      className={`rounded-full px-3 py-1 text-xs ${
                        banner.is_active
                          ? "bg-green-50 text-green-700"
                          : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {banner.is_active ? "فعال" : "غیرفعال"}
                    </span>
                  </div>

                  {banner.subtitle && (
                    <p className="mt-1 text-sm text-[#806c75]">
                      {banner.subtitle}
                    </p>
                  )}

                  <p className="mt-2 line-clamp-2 text-xs text-[#9b858e]">
                    {banner.description || "بدون توضیحات"}
                  </p>

                  <p className="mt-2 text-xs text-[#a18d95]">
                    ترتیب نمایش: {banner.sort_order}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => openEditForm(banner)}
                    className="flex items-center gap-2 rounded-lg bg-[#f8edf1] px-3 py-2 text-xs text-[#936b7b] hover:bg-[#f0dfe5]"
                  >
                    <FiEdit2 />
                    ویرایش
                  </button>

                  <button
                    onClick={() => toggleBanner(banner)}
                    className="flex items-center gap-2 rounded-lg border border-[#eadde0] px-3 py-2 text-xs text-[#806c75]"
                  >
                    {banner.is_active ? <FiEyeOff /> : <FiEye />}
                    {banner.is_active ? "غیرفعال کردن" : "فعال کردن"}
                  </button>

                  <button
                    onClick={() => deleteBanner(banner.id)}
                    className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600 hover:bg-red-100"
                  >
                    <FiTrash2 />
                    حذف
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#f0e5e8] p-5">
              <h2 className="font-bold">
                {editingId ? "ویرایش بنر" : "افزودن بنر جدید"}
              </h2>

              <button
                onClick={() => setShowForm(false)}
                className="rounded-lg p-2 text-[#927e86] hover:bg-[#faf1f4]"
              >
                <FiX size={20} />
              </button>
            </div>

            <form onSubmit={saveBanner} className="space-y-5 p-5">
              <div>
                <label className="mb-2 block text-sm font-medium">
                  تصویر بنر
                </label>

                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#e8d7dd] bg-[#fcf8f9] p-5 transition hover:bg-[#faf1f4]">
                  {form.image ? (
                    <img
                      src={
                        form.image.startsWith("http")
                          ? form.image
                          : `${API}${form.image}`
                      }
                      alt="پیش‌نمایش بنر"
                      className="max-h-52 w-full rounded-lg object-contain"
                    />
                  ) : (
                    <>
                      <FiUpload className="mb-2 text-3xl text-[#b58b9a]" />
                      <span className="text-sm text-[#806c75]">
                        انتخاب تصویر بنر
                      </span>
                      <span className="mt-1 text-xs text-[#a18d95]">
                        حداکثر حجم ۵ مگابایت
                      </span>
                    </>
                  )}

                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploading}
                    onChange={(e) => {
                      uploadImage(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </label>

                {uploading && (
                  <p className="mt-2 text-xs text-[#a9788b]">
                    در حال آپلود تصویر...
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  عنوان اصلی
                </label>
                <input
                  className={inputClass}
                  value={form.title}
                  onChange={(e) => updateField("title", e.target.value)}
                  placeholder="مثلاً زیبایی در کنار آرامش"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  عنوان دوم
                </label>
                <input
                  className={inputClass}
                  value={form.subtitle}
                  onChange={(e) => updateField("subtitle", e.target.value)}
                  placeholder="عنوان خط دوم"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  توضیحات
                </label>
                <textarea
                  rows={3}
                  className={inputClass}
                  value={form.description}
                  onChange={(e) => updateField("description", e.target.value)}
                  placeholder="توضیحات بنر..."
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    متن دکمه
                  </label>
                  <input
                    className={inputClass}
                    value={form.button_text}
                    onChange={(e) =>
                      updateField("button_text", e.target.value)
                    }
                    placeholder="مشاهده محصولات"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    لینک دکمه
                  </label>
                  <input
                    className={inputClass}
                    value={form.button_link}
                    onChange={(e) =>
                      updateField("button_link", e.target.value)
                    }
                    placeholder="/products"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    ترتیب نمایش
                  </label>
                  <input
                    type="number"
                    min="0"
                    className={inputClass}
                    value={form.sort_order}
                    onChange={(e) =>
                      updateField("sort_order", e.target.value)
                    }
                  />
                </div>

                <div className="flex items-center gap-3 pt-7">
                  <input
                    id="banner-active"
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) =>
                      updateField("is_active", e.target.checked)
                    }
                    className="h-4 w-4 accent-[#a9788b]"
                  />
                  <label
                    htmlFor="banner-active"
                    className="text-sm"
                  >
                    نمایش بنر در سایت
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-3 border-t border-[#f0e5e8] pt-5">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-[#eadde0] px-5 py-3 text-sm text-[#806c75]"
                >
                  انصراف
                </button>

                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="flex items-center gap-2 rounded-xl bg-[#a9788b] px-6 py-3 text-sm text-white hover:bg-[#94677a] disabled:opacity-50"
                >
                  <FiSave />
                  {saving
                    ? "در حال ذخیره..."
                    : editingId
                    ? "ذخیره تغییرات"
                    : "ثبت بنر"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
