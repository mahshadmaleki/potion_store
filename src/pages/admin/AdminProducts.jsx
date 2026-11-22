
import { useEffect, useState } from "react";

const API = "http://localhost:5000/api";
const SERVER = "http://localhost:5000";

function formatPrice(value) {
  return `${Number(value || 0).toLocaleString("fa-IR")} تومان`;
}

function getImageUrl(image) {
  if (!image || typeof image !== "string") return "";

  return image.startsWith("http")
    ? image
    : `${SERVER}/${image.replace(/^\/+/, "")}`;
}

function parseImages(images) {
  if (!images) return [];

  if (Array.isArray(images)) {
    return images
      .map((image) =>
        typeof image === "string" ? image : image?.url
      )
      .filter(Boolean);
  }

  if (typeof images === "string") {
    try {
      const parsed = JSON.parse(images);
      return Array.isArray(parsed) ? parseImages(parsed) : [];
    } catch {
      return [images];
    }
  }

  return [];
}

const emptyForm = {
  name: "",
  description: "",
  price: "",
  category: "",
  subcategory_id: "",
  stock: "0",
  images: [],
  variants: [],
};

function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 1,
  });
  const [refresh, setRefresh] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const token = localStorage.getItem("adminToken");

  const authHeaders = {
    Authorization: `Bearer ${token}`,
  };

  async function readResponse(response) {
    let data;

    try {
      data = await response.json();
    } catch {
      throw new Error("پاسخ سرور معتبر نیست.");
    }

    if (!response.ok || !data.success) {
      throw new Error(data.message || "عملیات ناموفق بود");
    }

    return data;
  }

  useEffect(() => {
    const controller = new AbortController();

    async function fetchProducts() {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: "12",
          sort: "newest",
        });

        if (search) {
          params.set("search", search);
        }

        const response = await fetch(
          `${API}/products?${params.toString()}`,
          { signal: controller.signal }
        );

        const data = await readResponse(response);

        setProducts(data.products || []);
        setPagination(
          data.pagination || { total: 0, totalPages: 1 }
        );
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "دریافت محصولات ناموفق بود");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchProducts();

    return () => controller.abort();
  }, [page, search, refresh]);

  useEffect(() => {
    async function fetchCategories() {
      try {
        const response = await fetch(`${API}/categories`);
        const data = await readResponse(response);

        setCategories(data.categories || []);
      } catch (err) {
        setError(
          err.message || "دریافت دسته‌بندی‌ها ناموفق بود"
        );
      }
    }

    fetchCategories();
  }, []);

  useEffect(() => {
    if (!form.category) {
      setSubcategories([]);
      return;
    }

    const selectedCategory = categories.find(
      (category) => category.slug === form.category
    );

    if (!selectedCategory) return;

    async function fetchSubcategories() {
      try {
        const params = new URLSearchParams({
          category_id: String(selectedCategory.id),
        });

        const response = await fetch(
          `${API}/subcategories?${params.toString()}`
        );

        const data = await readResponse(response);

        setSubcategories(data.subcategories || []);
      } catch (err) {
        setError(
          err.message || "دریافت زیردسته‌ها ناموفق بود"
        );
      }
    }

    fetchSubcategories();
  }, [form.category, categories]);

  function updateField(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function openNewForm() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function openEditForm(product) {
    setEditingId(product.id);
    setError("");
    setSuccess("");

    setForm({
      name: product.name || "",
      description: product.description || "",
      price: String(product.price ?? ""),
      category: product.category || "",
      subcategory_id: product.subcategory_id
        ? String(product.subcategory_id)
        : "",
      stock: String(product.stock || 0),
      images: parseImages(product.images),
      variants: (product.variants || []).map((variant) => ({
        id: variant.id,
        color: variant.color || "",
        size: variant.size || "",
        stock: String(variant.stock ?? 0),
      })),
    });

    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
    setSuccess("");
  }

  async function handleImageUpload(event) {
    const input = event.target;
    const files = Array.from(input.files || []);

    input.value = "";

    if (!files.length) return;

    if (!token) {
      setError("نشست مدیر پیدا نشد. دوباره وارد پنل شوید.");
      return;
    }

    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        setError("فقط فایل تصویری قابل انتخاب است.");
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        setError(
          `حجم تصویر ${file.name} بیشتر از ۵ مگابایت است.`
        );
        return;
      }
    }

    if (form.images.length + files.length > 8) {
      setError("حداکثر ۸ تصویر برای هر محصول مجاز است.");
      return;
    }

    setUploading(true);
    setError("");
    setSuccess("");

    try {
      const formData = new FormData();

      files.forEach((file) => {
        formData.append("images", file);
      });

      const response = await fetch(`${API}/admin/upload`, {
        method: "POST",
        headers: authHeaders,
        body: formData,
      });

      // پاسخ آپلود، فیلد success ندارد؛
      // بنابراین اینجا نباید از readResponse استفاده شود.
      let data;

      try {
        data = await response.json();
      } catch {
        throw new Error("پاسخ سرور برای آپلود معتبر نیست.");
      }

      if (!response.ok) {
        throw new Error(
          data.message || "آپلود تصاویر ناموفق بود"
        );
      }

      const uploadedImages = (data.images || [])
        .map((image) =>
          typeof image === "string" ? image : image?.url
        )
        .filter(Boolean);

      if (!uploadedImages.length) {
        throw new Error(
          "آدرس تصاویر آپلودشده دریافت نشد."
        );
      }

      setForm((previous) => ({
        ...previous,
        images: [
          ...previous.images,
          ...uploadedImages,
        ],
      }));

      setSuccess("تصاویر با موفقیت آپلود شدند.");
    } catch (err) {
      setError(err.message || "آپلود تصاویر ناموفق بود");
    } finally {
      setUploading(false);
    }
  }

  function removeImage(index) {
    setForm((previous) => ({
      ...previous,
      images: previous.images.filter(
        (_, i) => i !== index
      ),
    }));
  }

  function addVariant() {
    setForm((previous) => ({
      ...previous,
      variants: [
        ...previous.variants,
        {
          color: "",
          size: "",
          stock: "0",
        },
      ],
    }));
  }

  function updateVariant(index, name, value) {
    setForm((previous) => ({
      ...previous,
      variants: previous.variants.map((variant, i) =>
        i === index
          ? { ...variant, [name]: value }
          : variant
      ),
    }));
  }

  function removeVariant(index) {
    setForm((previous) => ({
      ...previous,
      variants: previous.variants.filter(
        (_, i) => i !== index
      ),
    }));
  }

  async function handleSave(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!token) {
      setError("نشست مدیر پیدا نشد. دوباره وارد پنل شوید.");
      return;
    }

    if (uploading) {
      setError(
        "لطفاً تا پایان آپلود تصاویر صبر کنید."
      );
      return;
    }

    if (!form.name.trim()) {
      setError("نام محصول را وارد کنید.");
      return;
    }

    if (!form.category) {
      setError("دسته‌بندی محصول را انتخاب کنید.");
      return;
    }

    if (
      form.variants.some(
        (variant) =>
          !variant.color.trim() ||
          !variant.size.trim() ||
          variant.stock === "" ||
          Number(variant.stock) < 0 ||
          !Number.isInteger(Number(variant.stock))
      )
    ) {
      setError(
        "اطلاعات رنگ، سایز و موجودی تنوع‌ها را بررسی کنید."
      );
      return;
    }

    const payload = {
      name: form.name.trim(),
      description: form.description,
      price: Number(form.price),
      category: form.category,
      subcategory_id: form.subcategory_id || null,
      stock: Number(form.stock || 0),
      images: form.images,
      variants: form.variants.map((variant) => ({
        ...(variant.id ? { id: variant.id } : {}),
        color: variant.color.trim(),
        size: variant.size.trim(),
        stock: Number(variant.stock),
      })),
    };

    if (
      !Number.isFinite(payload.price) ||
      payload.price < 0
    ) {
      setError("قیمت محصول معتبر نیست.");
      return;
    }

    setSaving(true);

    try {
      const url = editingId
        ? `${API}/products/${editingId}`
        : `${API}/products`;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          ...authHeaders,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await readResponse(response);

      setSuccess(data.message || "محصول ذخیره شد.");
      setShowForm(false);
      setEditingId(null);
      setForm({ ...emptyForm });
      setRefresh((value) => value + 1);
    } catch (err) {
      setError(err.message || "ذخیره محصول ناموفق بود");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(product) {
    const confirmed = window.confirm(
      `آیا از غیرفعال کردن محصول «${product.name}» مطمئن هستید؟`
    );

    if (!confirmed) return;

    if (!token) {
      setError("نشست مدیر پیدا نشد. دوباره وارد پنل شوید.");
      return;
    }

    try {
      const response = await fetch(
        `${API}/products/${product.id}`,
        {
          method: "DELETE",
          headers: authHeaders,
        }
      );

      const data = await readResponse(response);

      setSuccess(data.message || "محصول غیرفعال شد.");
      setRefresh((value) => value + 1);
    } catch (err) {
      setError(
        err.message || "غیرفعال کردن محصول ناموفق بود"
      );
    }
  }

  function handleSearch(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  return (
    <div>
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-[#493b3d]">
            مدیریت محصولات
          </h3>
          <p className="mt-2 text-sm text-[#71615e]">
            مشاهده و مدیریت محصولات فروشگاه پشن
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl bg-[#f8e9ec] px-4 py-3 text-sm font-bold text-[#a9566b]">
            تعداد محصولات:{" "}
            {pagination.total.toLocaleString("fa-IR")}
          </div>

          <button
            type="button"
            onClick={openNewForm}
            className="rounded-xl bg-[#bd7888] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#a9566b]"
          >
            + افزودن محصول
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {success && !showForm && (
        <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-700">
          {success}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSave}
          className="mb-7 rounded-[20px] border border-[#eee7e4] bg-white p-5 shadow-sm md:p-7"
        >
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h4 className="text-base font-bold text-[#493b3d]">
              {editingId
                ? "ویرایش محصول"
                : "افزودن محصول جدید"}
            </h4>

            <button
              type="button"
              onClick={closeForm}
              className="rounded-lg bg-[#f5eeee] px-4 py-2 text-sm font-semibold text-[#766461]"
            >
              بستن فرم
            </button>
          </div>

          {success && (
            <div className="mb-4 rounded-xl bg-green-50 p-3 text-sm text-green-700">
              {success}
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-bold text-[#625250]">
                نام محصول *
              </label>
              <input
                required
                value={form.name}
                onChange={(e) =>
                  updateField("name", e.target.value)
                }
                placeholder="مثلاً لباس خواب ساتن"
                className="w-full rounded-xl border border-[#eee1df] bg-[#fdfafa] px-4 py-3 text-sm outline-none focus:border-[#bd7888]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-[#625250]">
                قیمت (تومان) *
              </label>
              <input
                required
                type="number"
                min="0"
                value={form.price}
                onChange={(e) =>
                  updateField("price", e.target.value)
                }
                placeholder="مثلاً 850000"
                className="w-full rounded-xl border border-[#eee1df] bg-[#fdfafa] px-4 py-3 text-sm outline-none focus:border-[#bd7888]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-[#625250]">
                دسته‌بندی *
              </label>
              <select
                required
                value={form.category}
                onChange={(e) => {
                  setForm((previous) => ({
                    ...previous,
                    category: e.target.value,
                    subcategory_id: "",
                  }));
                }}
                className="w-full rounded-xl border border-[#eee1df] bg-[#fdfafa] px-4 py-3 text-sm outline-none focus:border-[#bd7888]"
              >
                <option value="">
                  انتخاب دسته‌بندی
                </option>
                {categories.map((category) => (
                  <option
                    key={category.id}
                    value={category.slug}
                  >
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-[#625250]">
                زیردسته
              </label>
              <select
                value={form.subcategory_id}
                onChange={(e) =>
                  updateField("subcategory_id", e.target.value)
                }
                disabled={!form.category}
                className="w-full rounded-xl border border-[#eee1df] bg-[#fdfafa] px-4 py-3 text-sm outline-none focus:border-[#bd7888] disabled:opacity-50"
              >
                <option value="">بدون زیردسته</option>
                {subcategories.map((subcategory) => (
                  <option
                    key={subcategory.id}
                    value={subcategory.id}
                  >
                    {subcategory.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-bold text-[#625250]">
                توضیحات محصول
              </label>
              <textarea
                rows="4"
                value={form.description}
                onChange={(e) =>
                  updateField("description", e.target.value)
                }
                placeholder="توضیحات محصول را وارد کنید..."
                className="w-full rounded-xl border border-[#eee1df] bg-[#fdfafa] px-4 py-3 text-sm outline-none focus:border-[#bd7888]"
              />
            </div>

            {form.variants.length === 0 && (
              <div>
                <label className="mb-2 block text-sm font-bold text-[#625250]">
                  موجودی محصول
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.stock}
                  onChange={(e) =>
                    updateField("stock", e.target.value)
                  }
                  className="w-full rounded-xl border border-[#eee1df] bg-[#fdfafa] px-4 py-3 text-sm outline-none focus:border-[#bd7888]"
                />
              </div>
            )}
          </div>

          <div className="mt-7 border-t border-[#f1eae7] pt-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h5 className="font-bold text-[#493b3d]">
                  تصاویر محصول
                </h5>
                <p className="mt-1 text-xs text-[#81716e]">
                  حداکثر ۸ تصویر، هر تصویر حداکثر ۵ مگابایت
                </p>
              </div>

              <div>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={
                    uploading || form.images.length >= 8
                  }
                  onChange={handleImageUpload}
                  className="block w-full max-w-[280px] text-sm text-[#625250] file:ml-3 file:cursor-pointer file:rounded-xl file:border-0 file:bg-[#bd7888] file:px-5 file:py-3 file:font-bold file:text-white"
                />
              </div>
            </div>

            {uploading && (
              <p className="mb-4 rounded-xl bg-[#f8e9ec] p-3 text-sm font-medium text-[#a9566b]">
                در حال آپلود تصاویر، لطفاً صبر کنید...
              </p>
            )}

            {form.images.length === 0 ? (
              <div className="rounded-xl border-2 border-dashed border-[#eadbd9] bg-[#fdfafa] p-8 text-center text-sm text-[#998b88]">
                هنوز تصویری برای این محصول انتخاب نشده است.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                {form.images.map((image, index) => (
                  <div
                    key={`${image}-${index}`}
                    className="relative overflow-hidden rounded-xl border border-[#eee7e4] bg-[#faf5f3]"
                  >
                    <img
                      src={getImageUrl(image)}
                      alt={`تصویر ${index + 1}`}
                      className="h-36 w-full object-cover"
                    />

                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      className="absolute left-2 top-2 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white shadow"
                    >
                      حذف
                    </button>

                    {index === 0 && (
                      <span className="absolute bottom-2 right-2 rounded-lg bg-white/90 px-2 py-1 text-xs font-bold text-[#a9566b]">
                        تصویر اصلی
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-7 border-t border-[#f1eae7] pt-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h5 className="font-bold text-[#493b3d]">
                  رنگ، سایز و موجودی
                </h5>
                <p className="mt-1 text-xs text-[#81716e]">
                  برای محصولاتی که تنوع رنگ یا سایز دارند
                </p>
              </div>

              <button
                type="button"
                onClick={addVariant}
                className="rounded-xl bg-[#f8e9ec] px-4 py-2.5 text-sm font-bold text-[#a9566b] hover:bg-[#f3dfe4]"
              >
                + افزودن تنوع
              </button>
            </div>

            {form.variants.length === 0 ? (
              <p className="rounded-xl bg-[#fdfafa] p-4 text-sm text-[#81716e]">
                هنوز تنوعی اضافه نشده است.
              </p>
            ) : (
              <div className="space-y-3">
                {form.variants.map((variant, index) => (
                  <div
                    key={variant.id || `new-${index}`}
                    className="grid grid-cols-1 items-end gap-3 rounded-xl border border-[#eee7e4] bg-[#fdfafa] p-4 sm:grid-cols-4"
                  >
                    <div>
                      <label className="mb-2 block text-xs font-bold text-[#625250]">
                        رنگ
                      </label>
                      <input
                        required
                        value={variant.color}
                        onChange={(e) =>
                          updateVariant(
                            index,
                            "color",
                            e.target.value
                          )
                        }
                        placeholder="صورتی"
                        className="w-full rounded-lg border border-[#eee1df] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#bd7888]"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-bold text-[#625250]">
                        سایز
                      </label>
                      <input
                        required
                        value={variant.size}
                        onChange={(e) =>
                          updateVariant(
                            index,
                            "size",
                            e.target.value
                          )
                        }
                        placeholder="M"
                        className="w-full rounded-lg border border-[#eee1df] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#bd7888]"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-bold text-[#625250]">
                        موجودی
                      </label>
                      <input
                        required
                        type="number"
                        min="0"
                        value={variant.stock}
                        onChange={(e) =>
                          updateVariant(
                            index,
                            "stock",
                            e.target.value
                          )
                        }
                        className="w-full rounded-lg border border-[#eee1df] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#bd7888]"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => removeVariant(index)}
                      className="rounded-lg bg-[#fbeeee] px-3 py-2.5 text-sm font-bold text-[#ad6262] hover:bg-[#f5dede]"
                    >
                      حذف تنوع
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-7 flex flex-wrap gap-3 border-t border-[#f1eae7] pt-6">
            <button
              type="submit"
              disabled={saving || uploading}
              className="rounded-xl bg-[#bd7888] px-7 py-3 text-sm font-bold text-white transition hover:bg-[#a9566b] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving
                ? "در حال ذخیره..."
                : editingId
                  ? "ذخیره تغییرات"
                  : "ثبت محصول"}
            </button>

            <button
              type="button"
              onClick={closeForm}
              className="rounded-xl bg-[#f5eeee] px-6 py-3 text-sm font-bold text-[#766461]"
            >
              انصراف
            </button>
          </div>
        </form>
      )}

      <form
        onSubmit={handleSearch}
        className="mb-6 flex flex-wrap gap-3 rounded-2xl border border-[#eee7e4] bg-white p-4"
      >
        <input
          type="text"
          value={searchInput}
          onChange={(event) =>
            setSearchInput(event.target.value)
          }
          placeholder="جست‌وجوی نام محصول..."
          className="min-w-[200px] flex-1 rounded-xl border border-[#eee1df] bg-[#fdfafa] px-4 py-3 text-sm text-[#493b3d] outline-none transition placeholder:text-[#998b88] focus:border-[#bd7888]"
        />

        <button
          type="submit"
          className="rounded-xl bg-[#bd7888] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#a9566b]"
        >
          جست‌وجو
        </button>

        {search && (
          <button
            type="button"
            onClick={() => {
              setSearchInput("");
              setSearch("");
              setPage(1);
            }}
            className="rounded-xl bg-[#f5eeee] px-5 py-3 text-sm font-semibold text-[#766461] hover:bg-[#eee3e3]"
          >
            پاک کردن جست‌وجو
          </button>
        )}
      </form>

      <div className="overflow-hidden rounded-[20px] border border-[#eee7e4] bg-white shadow-sm">
        {loading ? (
          <div className="p-12 text-center text-sm font-semibold text-[#71615e]">
            در حال دریافت محصولات...
          </div>
        ) : products.length === 0 ? (
          <div className="p-12 text-center">
            <div className="mb-4 text-4xl text-[#bd7888]">
              ♡
            </div>
            <p className="font-bold text-[#493b3d]">
              محصولی پیدا نشد
            </p>
            <p className="mt-2 text-sm text-[#71615e]">
              محصولی مطابق جست‌وجوی شما وجود ندارد.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-right">
                <thead className="bg-[#faf5f3] text-xs font-bold text-[#625250]">
                  <tr>
                    <th className="px-5 py-4">محصول</th>
                    <th className="px-5 py-4">دسته‌بندی</th>
                    <th className="px-5 py-4">قیمت</th>
                    <th className="px-5 py-4">موجودی</th>
                    <th className="px-5 py-4">تنوع‌ها</th>
                    <th className="px-5 py-4">عملیات</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#f1eae7]">
                  {products.map((product) => {
                    const image = parseImages(
                      product.images
                    )[0];

                    return (
                      <tr
                        key={product.id}
                        className="transition hover:bg-[#fdfafa]"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            {image ? (
                              <img
                                src={getImageUrl(image)}
                                alt={product.name}
                                className="h-14 w-14 rounded-xl border border-[#eee7e4] object-cover"
                              />
                            ) : (
                              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#f8e9ec] text-2xl text-[#bd7888]">
                                ♡
                              </div>
                            )}

                            <div>
                              <p className="text-sm font-bold text-[#493b3d]">
                                {product.name}
                              </p>
                              <p className="mt-1 text-xs text-[#766461]">
                                شناسه:{" "}
                                {Number(product.id).toLocaleString(
                                  "fa-IR"
                                )}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4 text-sm font-medium text-[#625250]">
                          {product.category_name ||
                            product.category ||
                            "—"}

                          {product.subcategory_name && (
                            <p className="mt-1 text-xs text-[#81716e]">
                              {product.subcategory_name}
                            </p>
                          )}
                        </td>

                        <td className="px-5 py-4 text-sm font-bold text-[#493b3d]">
                          {formatPrice(product.price)}
                        </td>

                        <td className="px-5 py-4 text-sm font-bold text-[#625250]">
                          {Number(
                            product.stock || 0
                          ).toLocaleString("fa-IR")}
                        </td>

                        <td className="px-5 py-4 text-sm font-medium text-[#625250]">
                          {(product.variants || []).length.toLocaleString(
                            "fa-IR"
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                openEditForm(product)
                              }
                              className="rounded-lg bg-[#f8e9ec] px-3 py-2 text-xs font-bold text-[#a9566b] transition hover:bg-[#f3dfe4]"
                            >
                              ویرایش
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleDelete(product)
                              }
                              className="rounded-lg bg-[#fbeeee] px-3 py-2 text-xs font-bold text-[#ad6262] transition hover:bg-[#f5dede]"
                            >
                              غیرفعال کردن
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f1eae7] px-5 py-4">
              <p className="text-xs font-medium text-[#71615e]">
                صفحه {page.toLocaleString("fa-IR")} از{" "}
                {Number(
                  pagination.totalPages || 1
                ).toLocaleString("fa-IR")}
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() =>
                    setPage((value) => value - 1)
                  }
                  className="rounded-lg border border-[#eee1df] px-4 py-2 text-xs font-bold text-[#625250] transition hover:bg-[#faf3f2] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  قبلی
                </button>

                <button
                  type="button"
                  disabled={
                    page >= (pagination.totalPages || 1)
                  }
                  onClick={() =>
                    setPage((value) => value + 1)
                  }
                  className="rounded-lg border border-[#eee1df] px-4 py-2 text-xs font-bold text-[#625250] transition hover:bg-[#faf3f2] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  بعدی
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default AdminProducts;
