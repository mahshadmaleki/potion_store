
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
  FiPackage,
  FiSearch,
  FiArrowUp,
  FiArrowDown,
} from "react-icons/fi";

const API = "http://localhost:5000";

const emptyForm = {
  title: "",
  slug: "",
  subtitle: "",
  description: "",
  image: "",
  button_text: "مشاهده محصولات",
  button_link: "",
  sort_order: 0,
  is_active: true,
};

export default function AdminCollections() {
  const [collections, setCollections] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [productSearch, setProductSearch] = useState("");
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

  const imageUrl = (image) =>
    image
      ? image.startsWith("http")
        ? image
        : `${API}${image}`
      : "";

  const loadCollections = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API}/api/admin/collections`, {
        headers,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "دریافت کالکشن‌ها ناموفق بود");
      }

      setCollections(data.collections || []);
    } catch (err) {
      setError(err.message || "خطا در دریافت کالکشن‌ها");
    } finally {
      setLoading(false);
    }
  };

  const loadProducts = async () => {
    try {
      const response = await fetch(`${API}/api/products?limit=100`, {
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "دریافت محصولات ناموفق بود");
      }

      setProducts(
        Array.isArray(data)
          ? data
          : data.products || []
      );
    } catch (err) {
      setError(err.message || "خطا در دریافت محصولات");
    }
  };

  useEffect(() => {
    loadCollections();
    loadProducts();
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
      sort_order: collections.length + 1,
    });
    setSelectedProducts([]);
    setProductSearch("");
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const openEditForm = async (collection) => {
    try {
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API}/api/admin/collections/${collection.id}`,
        { headers }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "دریافت جزئیات کالکشن ناموفق بود");
      }

      setEditingId(collection.id);

      setForm({
        title: data.collection.title || "",
        slug: data.collection.slug || "",
        subtitle: data.collection.subtitle || "",
        description: data.collection.description || "",
        image: data.collection.image || "",
        button_text: data.collection.button_text || "",
        button_link: data.collection.button_link || "",
        sort_order: data.collection.sort_order ?? 0,
        is_active: data.collection.is_active,
      });

      setSelectedProducts(
        (data.products || []).map((product) => ({
          ...product,
          sort_order: product.collection_sort_order ?? 0,
        }))
      );

      setProductSearch("");
      setShowForm(true);
    } catch (err) {
      setError(err.message || "خطا در دریافت کالکشن");
    }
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

      const response = await fetch(`${API}/api/admin/upload`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body,
      });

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

  const saveCollection = async (e) => {
    e.preventDefault();

    if (!form.title.trim() || !form.slug.trim()) {
      setError("عنوان و آدرس کالکشن الزامی است");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const url = editingId
        ? `${API}/api/admin/collections/${editingId}`
        : `${API}/api/admin/collections`;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers,
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "ذخیره کالکشن ناموفق بود");
      }

      const collectionId = editingId || data.collection.id;

      // ابتدا محصولات قبلی کالکشن حذف می‌شوند
      if (editingId) {
        const oldProductsResponse = await fetch(
          `${API}/api/admin/collections/${collectionId}`,
          { headers }
        );

        const oldData = await oldProductsResponse.json();

        if (!oldProductsResponse.ok || !oldData.success) {
          throw new Error("دریافت محصولات قبلی کالکشن ناموفق بود");
        }

        for (const product of oldData.products || []) {
          const deleteResponse = await fetch(
            `${API}/api/admin/collections/${collectionId}/products/${product.id}`,
            {
              method: "DELETE",
              headers,
            }
          );

          const deleteData = await deleteResponse.json();

          if (!deleteResponse.ok || !deleteData.success) {
            throw new Error(deleteData.message || "حذف محصول قبلی ناموفق بود");
          }
        }
      }

      // ثبت محصولات انتخاب‌شده با ترتیب نمایش
      for (let index = 0; index < selectedProducts.length; index++) {
        const product = selectedProducts[index];

        const productResponse = await fetch(
          `${API}/api/admin/collections/${collectionId}/products`,
          {
            method: "POST",
            headers,
            body: JSON.stringify({
              product_id: product.id,
              sort_order: index + 1,
            }),
          }
        );

        const productData = await productResponse.json();

        if (!productResponse.ok || !productData.success) {
          throw new Error(
            productData.message || "ثبت محصولات کالکشن ناموفق بود"
          );
        }
      }

      setSuccess(data.message || "کالکشن ذخیره شد");
      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
      setSelectedProducts([]);

      await loadCollections();
    } catch (err) {
      setError(err.message || "خطا در ذخیره کالکشن");
    } finally {
      setSaving(false);
    }
  };

  const toggleCollection = async (collection) => {
    try {
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API}/api/admin/collections/${collection.id}`,
        {
          method: "PUT",
          headers,
          body: JSON.stringify({
            ...collection,
            is_active: !collection.is_active,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "تغییر وضعیت ناموفق بود");
      }

      setSuccess("وضعیت کالکشن تغییر کرد");
      await loadCollections();
    } catch (err) {
      setError(err.message || "خطا در تغییر وضعیت");
    }
  };

  const deleteCollection = async (id) => {
    if (!window.confirm("از حذف این کالکشن مطمئنی؟")) return;

    try {
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API}/api/admin/collections/${id}`,
        {
          method: "DELETE",
          headers,
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "حذف کالکشن ناموفق بود");
      }

      setSuccess("کالکشن حذف شد");
      await loadCollections();
    } catch (err) {
      setError(err.message || "خطا در حذف کالکشن");
    }
  };

  const addProduct = (product) => {
    if (selectedProducts.some((item) => item.id === product.id)) return;

    setSelectedProducts((prev) => [
      ...prev,
      { ...product, sort_order: prev.length + 1 },
    ]);
  };

  const removeProduct = (id) => {
    setSelectedProducts((prev) =>
      prev.filter((product) => product.id !== id)
    );
  };

  const moveProduct = (index, direction) => {
    const nextIndex = index + direction;

    if (nextIndex < 0 || nextIndex >= selectedProducts.length) return;

    setSelectedProducts((prev) => {
      const updated = [...prev];
      [updated[index], updated[nextIndex]] = [
        updated[nextIndex],
        updated[index],
      ];
      return updated;
    });
  };

  const filteredProducts = products.filter((product) => {
    const search = productSearch.trim().toLowerCase();

    return (
      !search ||
      product.name?.toLowerCase().includes(search) ||
      String(product.id).includes(search)
    );
  });

  return (
    <div dir="rtl" className="space-y-6 text-[#514047]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#59434d]">
            مدیریت کالکشن‌ها
          </h1>
          <p className="mt-2 text-sm text-[#9b858e]">
            کالکشن‌ها و محصولات منتخب فروشگاه را مدیریت کن.
          </p>
        </div>

        <button
          onClick={openNewForm}
          className="flex items-center gap-2 rounded-xl bg-[#a9788b] px-5 py-3 text-sm text-white transition hover:bg-[#94677a]"
        >
          <FiPlus />
          افزودن کالکشن جدید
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
          <h2 className="font-bold">فهرست کالکشن‌ها</h2>

          <button
            onClick={loadCollections}
            className="flex items-center gap-2 text-sm text-[#927e86] hover:text-[#80596a]"
          >
            <FiRefreshCw />
            بروزرسانی
          </button>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-[#9b858e]">
            در حال دریافت کالکشن‌ها...
          </div>
        ) : collections.length === 0 ? (
          <div className="py-16 text-center">
            <FiPackage className="mx-auto mb-3 text-4xl text-[#c7aab5]" />
            <p className="text-sm text-[#9b858e]">
              هنوز کالکشنی ثبت نشده است.
            </p>
            <button
              onClick={openNewForm}
              className="mt-4 text-sm font-semibold text-[#a9788b]"
            >
              افزودن اولین کالکشن
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {collections.map((collection) => (
              <div
                key={collection.id}
                className="flex flex-col gap-4 rounded-2xl border border-[#f0e5e8] p-4 lg:flex-row lg:items-center"
              >
                <div className="h-32 w-full overflow-hidden rounded-xl bg-[#fcf8f9] lg:w-48 lg:shrink-0">
                  {collection.image ? (
                    <img
                      src={imageUrl(collection.image)}
                      alt={collection.title}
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
                      {collection.title}
                    </h3>

                    <span
                      className={`rounded-full px-3 py-1 text-xs ${
                        collection.is_active
                          ? "bg-green-50 text-green-700"
                          : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {collection.is_active ? "فعال" : "غیرفعال"}
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-[#a18d95]">
                    آدرس: {collection.slug}
                  </p>

                  <p className="mt-2 text-xs text-[#9b858e]">
                    {collection.description || "بدون توضیحات"}
                  </p>

                  <p className="mt-2 text-xs text-[#a18d95]">
                    تعداد محصولات: {collection.product_count || 0}
                    {" · "}
                    ترتیب نمایش: {collection.sort_order}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => openEditForm(collection)}
                    className="flex items-center gap-2 rounded-lg bg-[#f8edf1] px-3 py-2 text-xs text-[#936b7b] hover:bg-[#f0dfe5]"
                  >
                    <FiEdit2 />
                    ویرایش
                  </button>

                  <button
                    onClick={() => toggleCollection(collection)}
                    className="flex items-center gap-2 rounded-lg border border-[#eadde0] px-3 py-2 text-xs text-[#806c75]"
                  >
                    {collection.is_active ? <FiEyeOff /> : <FiEye />}
                    {collection.is_active ? "غیرفعال کردن" : "فعال کردن"}
                  </button>

                  <button
                    onClick={() => deleteCollection(collection.id)}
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
          <div className="my-auto w-full max-w-3xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#f0e5e8] p-5">
              <h2 className="font-bold">
                {editingId ? "ویرایش کالکشن" : "افزودن کالکشن جدید"}
              </h2>

              <button
                onClick={() => setShowForm(false)}
                className="rounded-lg p-2 text-[#927e86] hover:bg-[#faf1f4]"
              >
                <FiX size={20} />
              </button>
            </div>

            <form onSubmit={saveCollection} className="space-y-5 p-5">
              <div>
                <label className="mb-2 block text-sm font-medium">
                  تصویر بنر کالکشن
                </label>

                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#e8d7dd] bg-[#fcf8f9] p-5 transition hover:bg-[#faf1f4]">
                  {form.image ? (
                    <img
                      src={imageUrl(form.image)}
                      alt="پیش‌نمایش کالکشن"
                      className="max-h-52 w-full rounded-lg object-contain"
                    />
                  ) : (
                    <>
                      <FiUpload className="mb-2 text-3xl text-[#b58b9a]" />
                      <span className="text-sm text-[#806c75]">
                        انتخاب تصویر کالکشن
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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    عنوان کالکشن
                  </label>
                  <input
                    required
                    className={inputClass}
                    value={form.title}
                    onChange={(e) => updateField("title", e.target.value)}
                    placeholder="مثلاً کالکشن جدید"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    آدرس کالکشن (Slug)
                  </label>
                  <input
                    required
                    dir="ltr"
                    className={inputClass}
                    value={form.slug}
                    onChange={(e) => updateField("slug", e.target.value)}
                    placeholder="new"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  عنوان دوم
                </label>
                <input
                  className={inputClass}
                  value={form.subtitle}
                  onChange={(e) => updateField("subtitle", e.target.value)}
                  placeholder="عنوان فرعی کالکشن"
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
                  placeholder="توضیحات کالکشن..."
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
                    onChange={(e) => updateField("button_text", e.target.value)}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    لینک دکمه
                  </label>
                  <input
                    dir="ltr"
                    className={inputClass}
                    value={form.button_link}
                    onChange={(e) => updateField("button_link", e.target.value)}
                    placeholder="/collections/new"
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
                    onChange={(e) => updateField("sort_order", e.target.value)}
                  />
                </div>

                <div className="flex items-center gap-3 pt-7">
                  <input
                    id="collection-active"
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => updateField("is_active", e.target.checked)}
                    className="h-4 w-4 accent-[#a9788b]"
                  />
                  <label htmlFor="collection-active" className="text-sm">
                    نمایش کالکشن در سایت
                  </label>
                </div>
              </div>

              <div className="border-t border-[#f0e5e8] pt-5">
                <h3 className="mb-3 font-bold">
                  انتخاب محصولات کالکشن
                </h3>

                <div className="relative mb-4">
                  <FiSearch className="absolute right-4 top-3.5 text-[#a18d95]" />
                  <input
                    className={`${inputClass} pr-10`}
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="جستجوی نام یا شناسه محصول..."
                  />
                </div>

                <div className="max-h-64 space-y-2 overflow-y-auto rounded-xl border border-[#f0e5e8] p-3">
                  {filteredProducts.map((product) => {
                    const selected = selectedProducts.some(
                      (item) => item.id === product.id
                    );

                    return (
                      <div
                        key={product.id}
                        className="flex items-center gap-3 rounded-xl border border-[#f3e9ec] p-3"
                      >
                        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-[#fcf8f9]">
                          {product.images?.[0] && (
                            <img
                              src={imageUrl(
                                typeof product.images[0] === "string"
                                  ? product.images[0]
                                  : product.images[0]?.url
                              )}
                              alt={product.name}
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">
                            {product.name}
                          </p>
                          <p className="mt-1 text-xs text-[#a18d95]">
                            شناسه: {product.id}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            selected
                              ? removeProduct(product.id)
                              : addProduct(product)
                          }
                          className={`shrink-0 rounded-lg px-3 py-2 text-xs ${
                            selected
                              ? "bg-red-50 text-red-600"
                              : "bg-[#f8edf1] text-[#936b7b]"
                          }`}
                        >
                          {selected ? "حذف از انتخاب" : "افزودن"}
                        </button>
                      </div>
                    );
                  })}

                  {filteredProducts.length === 0 && (
                    <p className="py-5 text-center text-xs text-[#9b858e]">
                      محصولی پیدا نشد.
                    </p>
                  )}
                </div>

                <div className="mt-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="text-sm font-bold">
                      محصولات انتخاب‌شده
                    </h4>
                    <span className="text-xs text-[#a18d95]">
                      {selectedProducts.length} محصول
                    </span>
                  </div>

                  {selectedProducts.length === 0 ? (
                    <p className="rounded-xl bg-[#fcf8f9] p-5 text-center text-xs text-[#9b858e]">
                      هنوز محصولی انتخاب نشده است.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {selectedProducts.map((product, index) => (
                        <div
                          key={product.id}
                          className="flex items-center gap-3 rounded-xl border border-[#f0e5e8] p-3"
                        >
                          <span className="text-xs text-[#a18d95]">
                            {index + 1}
                          </span>

                          <p className="min-w-0 flex-1 truncate text-sm">
                            {product.name}
                          </p>

                          <button
                            type="button"
                            onClick={() => moveProduct(index, -1)}
                            disabled={index === 0}
                            className="rounded-lg border border-[#eadde0] p-2 disabled:opacity-30"
                            title="انتقال به بالا"
                          >
                            <FiArrowUp />
                          </button>

                          <button
                            type="button"
                            onClick={() => moveProduct(index, 1)}
                            disabled={index === selectedProducts.length - 1}
                            className="rounded-lg border border-[#eadde0] p-2 disabled:opacity-30"
                            title="انتقال به پایین"
                          >
                            <FiArrowDown />
                          </button>

                          <button
                            type="button"
                            onClick={() => removeProduct(product.id)}
                            className="rounded-lg bg-red-50 p-2 text-red-600"
                            title="حذف محصول"
                          >
                            <FiTrash2 />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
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
                    : "ثبت کالکشن"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

