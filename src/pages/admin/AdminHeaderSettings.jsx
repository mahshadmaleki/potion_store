
import { useEffect, useState } from "react";
import {
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiSave,
  FiX,
  FiImage,
  FiType,
  FiPower,
} from "react-icons/fi";

const API = "http://localhost:5000/api";

const emptyItem = {
  label: "",
  link: "/",
  parent_id: "",
  menu_group: "main",
  sort_order: 0,
  is_active: true,
};

function flattenMenu(items = [], parentId = null, inheritedGroup = null) {
  if (!Array.isArray(items)) return [];

  const result = [];

  items.forEach((item) => {
    const group = item.menu_group || inheritedGroup || "main";

    result.push({
      ...item,
      parent_id: item.parent_id ?? parentId,
      menu_group: group,
      children: undefined,
    });

    if (Array.isArray(item.children)) {
      result.push(...flattenMenu(item.children, item.id, group));
    }
  });

  return result;
}

function AdminHeaderSettings({ headers }) {
  const [settings, setSettings] = useState({
    logo_type: "text",
    logo_text: "poshen",
    logo_image_url: null,
    logo_size: "medium",
  });

  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [menuItems, setMenuItems] = useState([]);
  const [form, setForm] = useState(emptyItem);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function imageUrl(url) {
    if (!url) return "";
    return url.startsWith("http") ? url : `http://localhost:5000${url}`;
  }

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API}/admin/homepage/header-settings`,
        { headers }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "دریافت اطلاعات هدر ناموفق بود");
      }

      if (data.settings) {
        setSettings({
          logo_type: data.settings.logo_type || "text",
          logo_text: data.settings.logo_text || "poshen",
          logo_image_url: data.settings.logo_image_url || null,
          logo_size: data.settings.logo_size || "medium",
        });

        setLogoPreview(imageUrl(data.settings.logo_image_url));
      }

      const receivedItems = flattenMenu(data.menu || []);

      receivedItems.sort(
        (a, b) =>
          (a.menu_group || "").localeCompare(b.menu_group || "") ||
          Number(a.sort_order || 0) - Number(b.sort_order || 0) ||
          Number(a.id) - Number(b.id)
      );

      setMenuItems(receivedItems);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function handleLogoFile(file) {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("فقط فایل تصویری مجاز است.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("حجم تصویر نباید بیشتر از ۵ مگابایت باشد.");
      return;
    }

    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
    setSettings((prev) => ({ ...prev, logo_type: "image" }));
    setError("");
  }

  async function saveLogo(e) {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const formData = new FormData();
      formData.append("logo_type", settings.logo_type);
      formData.append("logo_text", settings.logo_text);
      formData.append("logo_size", settings.logo_size || "medium");

      if (logoFile) {
        formData.append("logo", logoFile);
      }

      const response = await fetch(
        `${API}/admin/homepage/header-settings`,
        {
          method: "PUT",
          headers: {
            Authorization: headers?.Authorization,
          },
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "ذخیره لوگو انجام نشد");
      }

      setSettings({
        logo_type: data.settings.logo_type || "text",
        logo_text: data.settings.logo_text || "poshen",
        logo_image_url: data.settings.logo_image_url || null,
        logo_size: data.settings.logo_size || "medium",
      });

      setLogoFile(null);
      setLogoPreview(imageUrl(data.settings.logo_image_url));
      setSuccess("تنظیمات لوگو ذخیره شد.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function resetMenuForm() {
    setForm(emptyItem);
    setEditingId(null);
    setShowForm(false);
  }

  function editItem(item) {
    setForm({
      label: item.label,
      link: item.link,
      parent_id: item.parent_id ?? "",
      menu_group: item.menu_group,
      sort_order: item.sort_order ?? 0,
      is_active: item.is_active,
    });

    setEditingId(item.id);
    setShowForm(true);
  }

  async function saveMenuItem(e) {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        ...form,
        parent_id: form.parent_id ? Number(form.parent_id) : null,
        sort_order: Number(form.sort_order),
      };

      const response = await fetch(
        editingId
          ? `${API}/admin/homepage/menu/${editingId}`
          : `${API}/admin/homepage/menu`,
        {
          method: editingId ? "PUT" : "POST",
          headers: {
            ...headers,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "ذخیره آیتم منو انجام نشد");
      }

      resetMenuForm();
      await loadData();
      setSuccess("آیتم منو با موفقیت ذخیره شد.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(item) {
    try {
      setError("");
      setSuccess("");

      const payload = {
        label: item.label,
        link: item.link,
        parent_id: item.parent_id ?? null,
        menu_group: item.menu_group,
        sort_order: Number(item.sort_order || 0),
        is_active: !item.is_active,
      };

      const response = await fetch(
        `${API}/admin/homepage/menu/${item.id}`,
        {
          method: "PUT",
          headers: {
            ...headers,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "تغییر وضعیت منو انجام نشد");
      }

      await loadData();

      setSuccess(
        payload.is_active
          ? "آیتم منو فعال شد."
          : "آیتم منو غیرفعال شد."
      );
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteItem(id) {
    if (!window.confirm("این آیتم و زیرمجموعه‌های آن حذف شوند؟")) return;

    try {
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API}/admin/homepage/menu/${id}`,
        {
          method: "DELETE",
          headers,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "حذف آیتم انجام نشد");
      }

      await loadData();
      setSuccess("آیتم منو حذف شد.");
    } catch (err) {
      setError(err.message);
    }
  }

  const groupNames = {
    main: "منوی اصلی",
    products: "منوی محصولات",
    categories: "منوی دسته‌بندی‌ها",
  };

  const parentOptions = menuItems.filter(
    (item) =>
      item.menu_group === form.menu_group &&
      item.parent_id == null &&
      item.id !== editingId
  );

  const groupedItems = ["main", "products", "categories"].map((group) => ({
    group,
    items: menuItems
      .filter((item) => item.menu_group === group)
      .sort(
        (a, b) =>
          Number(a.sort_order || 0) - Number(b.sort_order || 0)
      ),
  }));

  const previewSizes = {
    small: "max-h-12 max-w-[110px]",
    medium: "max-h-20 max-w-[180px]",
    large: "max-h-28 max-w-[240px]",
  };

  if (loading) {
    return (
      <p className="mt-6 text-center text-[#857676]">
        در حال دریافت اطلاعات...
      </p>
    );
  }

  return (
    <div dir="rtl" className="mt-6 space-y-8">
      {error && (
        <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl bg-green-50 p-4 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* تنظیمات لوگو */}
      <section className="rounded-2xl border border-[#E9DAD5] bg-white p-5">
        <h3 className="mb-5 flex items-center gap-2 text-lg font-bold text-[#3B3030]">
          <FiImage />
          تنظیمات لوگو
        </h3>

        <form onSubmit={saveLogo} className="space-y-5">
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                setSettings((prev) => ({ ...prev, logo_type: "text" }))
              }
              className={`flex items-center gap-2 rounded-xl border px-5 py-3 ${
                settings.logo_type === "text"
                  ? "border-[#C98F92] bg-[#FFF4F1] text-[#A9686C]"
                  : "border-[#E9DAD5]"
              }`}
            >
              <FiType />
              لوگوی متنی
            </button>

            <button
              type="button"
              onClick={() =>
                setSettings((prev) => ({ ...prev, logo_type: "image" }))
              }
              className={`flex items-center gap-2 rounded-xl border px-5 py-3 ${
                settings.logo_type === "image"
                  ? "border-[#C98F92] bg-[#FFF4F1] text-[#A9686C]"
                  : "border-[#E9DAD5]"
              }`}
            >
              <FiImage />
              لوگوی تصویری
            </button>
          </div>

          {settings.logo_type === "text" ? (
            <div>
              <label className="mb-2 block text-sm text-[#3B3030]">
                متن لوگو
              </label>

              <input
                value={settings.logo_text}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    logo_text: e.target.value,
                  }))
                }
                className="w-full rounded-xl border border-[#E9DAD5] px-4 py-3 outline-none focus:border-[#C98F92]"
                placeholder="poshen"
              />
            </div>
          ) : (
            <div>
              <div className="mb-4">
                <label className="mb-2 block text-sm text-[#3B3030]">
                  اندازه لوگو
                </label>

                <select
                  value={settings.logo_size || "medium"}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      logo_size: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-[#E9DAD5] bg-white px-4 py-3 outline-none focus:border-[#C98F92]"
                >
                  <option value="small">کوچک</option>
                  <option value="medium">متوسط</option>
                  <option value="large">بزرگ</option>
                </select>
              </div>

              <label className="mb-3 block text-sm text-[#3B3030]">
                تصویر لوگو
              </label>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#E9DAD5] p-6 text-sm text-[#857676] hover:bg-[#FFF9F5]">
                <FiImage size={28} className="mb-2" />
                انتخاب تصویر از سیستم

                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleLogoFile(e.target.files?.[0])}
                />
              </label>

              {logoPreview && (
                <div className="mt-4 flex min-h-32 items-center justify-center rounded-xl bg-[#FFF9F5] p-5">
                  <img
                    src={logoPreview}
                    alt="پیش‌نمایش لوگو"
                    className={`w-auto object-contain ${
                      previewSizes[settings.logo_size] || previewSizes.medium
                    }`}
                  />
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-xl bg-[#3B3030] px-6 py-3 text-white transition hover:bg-[#594747] disabled:opacity-50"
          >
            <FiSave />
            {saving ? "در حال ذخیره..." : "ذخیره لوگو"}
          </button>
        </form>
      </section>

      {/* مدیریت منو */}
      <section className="rounded-2xl border border-[#E9DAD5] bg-white p-5">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-[#3B3030]">
            مدیریت منوی دسکتاپ و موبایل
          </h3>

          <button
            type="button"
            onClick={() => {
              resetMenuForm();
              setShowForm(true);
            }}
            className="flex items-center gap-2 rounded-xl bg-[#3B3030] px-4 py-3 text-sm text-white"
          >
            <FiPlus />
            افزودن آیتم منو
          </button>
        </div>

        <p className="mb-5 text-sm leading-7 text-[#857676]">
          تغییرات این بخش برای منوی دسکتاپ و موبایل از یک منبع مشترک ذخیره می‌شوند.
        </p>

        {showForm && (
          <form
            onSubmit={saveMenuItem}
            className="mb-6 space-y-4 rounded-xl bg-[#FFF9F5] p-4"
          >
            <h4 className="font-bold text-[#3B3030]">
              {editingId ? "ویرایش آیتم منو" : "آیتم جدید"}
            </h4>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm">عنوان</label>
                <input
                  required
                  value={form.label}
                  onChange={(e) =>
                    setForm({ ...form, label: e.target.value })
                  }
                  className="w-full rounded-lg border border-[#E9DAD5] bg-white px-3 py-3"
                  placeholder="مثلاً محصولات"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm">لینک</label>
                <input
                  required
                  value={form.link}
                  onChange={(e) =>
                    setForm({ ...form, link: e.target.value })
                  }
                  className="w-full rounded-lg border border-[#E9DAD5] bg-white px-3 py-3"
                  placeholder="/products"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm">گروه منو</label>
                <select
                  value={form.menu_group}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      menu_group: e.target.value,
                      parent_id: "",
                    })
                  }
                  className="w-full rounded-lg border border-[#E9DAD5] bg-white px-3 py-3"
                >
                  <option value="main">منوی اصلی</option>
                  <option value="products">منوی محصولات</option>
                  <option value="categories">منوی دسته‌بندی‌ها</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm">زیرمجموعه‌ی</label>
                <select
                  value={form.parent_id}
                  onChange={(e) =>
                    setForm({ ...form, parent_id: e.target.value })
                  }
                  className="w-full rounded-lg border border-[#E9DAD5] bg-white px-3 py-3"
                >
                  <option value="">آیتم اصلی</option>
                  {parentOptions.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm">ترتیب نمایش</label>
                <input
                  type="number"
                  value={form.sort_order}
                  onChange={(e) =>
                    setForm({ ...form, sort_order: e.target.value })
                  }
                  className="w-full rounded-lg border border-[#E9DAD5] bg-white px-3 py-3"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  id="menu-active"
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) =>
                    setForm({ ...form, is_active: e.target.checked })
                  }
                />
                <label htmlFor="menu-active" className="text-sm">
                  نمایش این آیتم در سایت
                </label>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#3B3030] px-5 py-3 text-white disabled:opacity-50"
              >
                {saving ? "در حال ذخیره..." : "ذخیره آیتم"}
              </button>

              <button
                type="button"
                onClick={resetMenuForm}
                className="flex items-center gap-2 rounded-xl border border-[#E9DAD5] px-5 py-3"
              >
                <FiX />
                انصراف
              </button>
            </div>
          </form>
        )}

        <div className="space-y-6">
          {groupedItems.map(({ group, items }) => (
            <div key={group}>
              <h4 className="mb-3 border-b border-[#E9DAD5] pb-2 font-bold text-[#3B3030]">
                {groupNames[group]}
              </h4>

              {items.length === 0 ? (
                <p className="py-3 text-sm text-[#A18F8F]">
                  هنوز آیتمی ثبت نشده است.
                </p>
              ) : (
                <div className="space-y-2">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 ${
                        item.is_active
                          ? "border-[#E9DAD5] bg-white"
                          : "border-gray-200 bg-gray-50 opacity-60"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          {item.parent_id != null && (
                            <span className="text-[#C98F92]">↳</span>
                          )}

                          <span className="font-medium text-[#3B3030]">
                            {item.label}
                          </span>

                          {!item.is_active && (
                            <span className="text-xs text-red-500">
                              غیرفعال
                            </span>
                          )}
                        </div>

                        <p className="mt-1 break-all text-xs text-[#A18F8F]">
                          {item.link}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleActive(item)}
                          title={item.is_active ? "غیرفعال کردن" : "فعال کردن"}
                          className={`rounded-lg p-2 ${
                            item.is_active
                              ? "bg-green-50 text-green-700"
                              : "bg-gray-200 text-gray-600"
                          }`}
                        >
                          <FiPower />
                        </button>

                        <button
                          type="button"
                          onClick={() => editItem(item)}
                          title="ویرایش"
                          className="rounded-lg bg-[#FFF4F1] p-2 text-[#A9686C]"
                        >
                          <FiEdit2 />
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteItem(item.id)}
                          title="حذف"
                          className="rounded-lg bg-red-50 p-2 text-red-600"
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default AdminHeaderSettings;
