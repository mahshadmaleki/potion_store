
import { useEffect, useState } from "react";
import {
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiSave,
  FiX,
  FiInstagram,
  FiMessageCircle,
  FiPhone,
  FiMail,
  FiSend,
  FiGlobe,
  FiLink,
} from "react-icons/fi";

const API = "http://localhost:5000";

const emptyMethod = {
  title: "",
  description: "",
  icon: "message-circle",
  link: "",
  button_text: "ارتباط با ما",
  sort_order: 0,
  is_active: true,
};

const iconOptions = [
  { value: "instagram", label: "اینستاگرام", Icon: FiInstagram },
  { value: "message-circle", label: "پیام‌رسان", Icon: FiMessageCircle },
  { value: "phone", label: "تلفن", Icon: FiPhone },
  { value: "mail", label: "ایمیل", Icon: FiMail },
  { value: "send", label: "تلگرام", Icon: FiSend },
  { value: "globe", label: "وب‌سایت", Icon: FiGlobe },
  { value: "link", label: "لینک", Icon: FiLink },
];

function getIcon(icon) {
  return iconOptions.find((item) => item.value === icon)?.Icon || FiLink;
}

function AdminContact() {
  const [page, setPage] = useState({
    welcome_text: "",
    title: "",
    description: "",
    bottom_title: "",
    bottom_description: "",
  });

  const [methods, setMethods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingPage, setSavingPage] = useState(false);
  const [savingMethod, setSavingMethod] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [methodForm, setMethodForm] = useState(emptyMethod);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const token = localStorage.getItem("adminToken");

  const authHeaders = {
    Authorization: `Bearer ${token}`,
  };

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API}/api/contact`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "دریافت اطلاعات ناموفق بود");
      }

      if (data.page) {
        setPage({
          welcome_text: data.page.welcome_text ?? "",
          title: data.page.title ?? "",
          description: data.page.description ?? "",
          bottom_title: data.page.bottom_title ?? "",
          bottom_description: data.page.bottom_description ?? "",
        });
      }

      setMethods(data.methods || []);
    } catch (err) {
      setError(err.message || "خطا در دریافت اطلاعات");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const updatePageField = (name, value) => {
    setPage((prev) => ({ ...prev, [name]: value }));
  };

  const updateMethodField = (name, value) => {
    setMethodForm((prev) => ({ ...prev, [name]: value }));
  };

  const savePage = async () => {
    try {
      setSavingPage(true);
      setMessage("");
      setError("");

      const response = await fetch(`${API}/api/admin/contact`, {
        method: "PUT",
        headers: {
          ...authHeaders,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(page),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "ذخیره اطلاعات ناموفق بود");
      }

      setMessage("اطلاعات صفحه تماس با ما ذخیره شد.");
    } catch (err) {
      setError(err.message || "خطا در ذخیره اطلاعات");
    } finally {
      setSavingPage(false);
    }
  };

  const openAddForm = () => {
    setEditingId(null);
    setMethodForm({
      ...emptyMethod,
      sort_order: methods.length + 1,
    });
    setShowForm(true);
    setMessage("");
    setError("");
  };

  const openEditForm = (method) => {
    setEditingId(method.id);
    setMethodForm({
      title: method.title || "",
      description: method.description || "",
      icon: method.icon || "message-circle",
      link: method.link || "",
      button_text: method.button_text || "",
      sort_order: method.sort_order ?? 0,
      is_active: method.is_active,
    });
    setShowForm(true);
    setMessage("");
    setError("");
  };

  const saveMethod = async (event) => {
    event.preventDefault();

    if (!methodForm.title.trim() || !methodForm.link.trim()) {
      setError("عنوان و لینک راه ارتباطی الزامی است.");
      return;
    }

    try {
      setSavingMethod(true);
      setMessage("");
      setError("");

      const url = editingId
        ? `${API}/api/admin/contact/methods/${editingId}`
        : `${API}/api/admin/contact/methods`;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          ...authHeaders,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(methodForm),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "ذخیره راه ارتباطی ناموفق بود");
      }

      setShowForm(false);
      setEditingId(null);
      setMethodForm(emptyMethod);
      setMessage(data.message || "راه ارتباطی ذخیره شد.");
      await loadData();
    } catch (err) {
      setError(err.message || "خطا در ذخیره راه ارتباطی");
    } finally {
      setSavingMethod(false);
    }
  };

  const deleteMethod = async (id) => {
    if (!window.confirm("از حذف این راه ارتباطی مطمئنی؟")) return;

    try {
      setMessage("");
      setError("");

      const response = await fetch(
        `${API}/api/admin/contact/methods/${id}`,
        {
          method: "DELETE",
          headers: authHeaders,
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "حذف راه ارتباطی ناموفق بود");
      }

      setMessage("راه ارتباطی حذف شد.");
      await loadData();
    } catch (err) {
      setError(err.message || "خطا در حذف راه ارتباطی");
    }
  };

  const toggleMethod = async (method) => {
    try {
      setMessage("");
      setError("");

      const response = await fetch(
        `${API}/api/admin/contact/methods/${method.id}`,
        {
          method: "PUT",
          headers: {
            ...authHeaders,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...method,
            is_active: !method.is_active,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "تغییر وضعیت ناموفق بود");
      }

      await loadData();
      setMessage("وضعیت راه ارتباطی تغییر کرد.");
    } catch (err) {
      setError(err.message || "خطا در تغییر وضعیت");
    }
  };

  const inputClass =
    "w-full rounded-xl border border-[#E9DAD5] bg-white px-4 py-3 text-sm text-[#3B3030] outline-none transition focus:border-[#C98F92]";

  const labelClass = "mb-2 block text-sm font-medium text-[#5F5050]";

  if (loading) {
    return (
      <div dir="rtl" className="p-8 text-center text-[#857676]">
        در حال دریافت اطلاعات...
      </div>
    );
  }

  return (
    <div dir="rtl" className="space-y-7 p-5 md:p-8">
      <div>
        <h1 className="text-2xl font-bold text-[#3B3030]">
          مدیریت تماس با ما
        </h1>
        <p className="mt-2 text-sm text-[#857676]">
          متن‌های صفحه و راه‌های ارتباطی فروشگاه را مدیریت کن.
        </p>
      </div>

      {message && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {message}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* تنظیمات اصلی صفحه */}
      <section className="rounded-2xl border border-[#E9DAD5] bg-white p-5 shadow-sm md:p-7">
        <h2 className="mb-6 text-lg font-bold text-[#3B3030]">
          تنظیمات صفحه تماس با ما
        </h2>

        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className={labelClass}>متن انگلیسی بالای صفحه</label>
            <input
              className={inputClass}
              value={page.welcome_text}
              onChange={(e) =>
                updatePageField("welcome_text", e.target.value)
              }
            />
          </div>

          <div>
            <label className={labelClass}>عنوان صفحه</label>
            <input
              className={inputClass}
              value={page.title}
              onChange={(e) => updatePageField("title", e.target.value)}
            />
          </div>

          <div className="md:col-span-2">
            <label className={labelClass}>توضیحات بالای صفحه</label>
            <textarea
              rows={3}
              className={inputClass}
              value={page.description}
              onChange={(e) =>
                updatePageField("description", e.target.value)
              }
            />
          </div>

          <div>
            <label className={labelClass}>عنوان بخش پایانی</label>
            <input
              className={inputClass}
              value={page.bottom_title}
              onChange={(e) =>
                updatePageField("bottom_title", e.target.value)
              }
            />
          </div>

          <div className="md:col-span-2">
            <label className={labelClass}>توضیحات بخش پایانی</label>
            <textarea
              rows={3}
              className={inputClass}
              value={page.bottom_description}
              onChange={(e) =>
                updatePageField("bottom_description", e.target.value)
              }
            />
          </div>
        </div>

        <button
          onClick={savePage}
          disabled={savingPage}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#C98F92] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#A9686C] disabled:opacity-50"
        >
          <FiSave />
          {savingPage ? "در حال ذخیره..." : "ذخیره تنظیمات صفحه"}
        </button>
      </section>

      {/* راه‌های ارتباطی */}
      <section className="rounded-2xl border border-[#E9DAD5] bg-white p-5 shadow-sm md:p-7">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#3B3030]">
              راه‌های ارتباطی
            </h2>
            <p className="mt-1 text-sm text-[#857676]">
              راه‌های ارتباطی نمایش داده‌شده در سایت
            </p>
          </div>

          <button
            onClick={openAddForm}
            className="inline-flex items-center gap-2 rounded-xl bg-[#C98F92] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#A9686C]"
          >
            <FiPlus />
            افزودن راه ارتباطی
          </button>
        </div>

        {methods.length === 0 ? (
          <p className="rounded-xl bg-[#FFF9F5] p-5 text-center text-sm text-[#857676]">
            هنوز راه ارتباطی ثبت نشده است.
          </p>
        ) : (
          <div className="space-y-4">
            {methods.map((method) => {
              const Icon = getIcon(method.icon);

              return (
                <div
                  key={method.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-[#E9DAD5] p-4 md:flex-row md:items-center"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F9E9E8]">
                      <Icon className="h-6 w-6 text-[#A9686C]" />
                    </div>

                    <div className="min-w-0">
                      <h3 className="font-bold text-[#3B3030]">
                        {method.title}
                      </h3>
                      <p className="mt-1 text-sm text-[#857676]">
                        {method.description}
                      </p>
                      <p className="mt-1 break-all text-xs text-[#A9686C]">
                        {method.link}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => toggleMethod(method)}
                      className={`rounded-lg px-3 py-2 text-xs font-medium ${
                        method.is_active
                          ? "bg-green-50 text-green-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {method.is_active ? "فعال" : "غیرفعال"}
                    </button>

                    <button
                      onClick={() => openEditForm(method)}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#F9E9E8] px-3 py-2 text-sm text-[#A9686C]"
                    >
                      <FiEdit2 />
                      ویرایش
                    </button>

                    <button
                      onClick={() => deleteMethod(method.id)}
                      className="inline-flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600"
                    >
                      <FiTrash2 />
                      حذف
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* فرم افزودن و ویرایش */}
      {showForm && (
        <div className="rounded-2xl border border-[#C98F92] bg-white p-5 shadow-sm md:p-7">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#3B3030]">
              {editingId ? "ویرایش راه ارتباطی" : "افزودن راه ارتباطی جدید"}
            </h2>

            <button
              onClick={() => setShowForm(false)}
              className="rounded-lg bg-[#FFF9F5] p-2 text-[#A9686C]"
            >
              <FiX />
            </button>
          </div>

          <form onSubmit={saveMethod} className="space-y-5">
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className={labelClass}>عنوان راه ارتباطی *</label>
                <input
                  className={inputClass}
                  value={methodForm.title}
                  onChange={(e) =>
                    updateMethodField("title", e.target.value)
                  }
                  placeholder="مثلاً پشتیبانی تلگرام"
                  required
                />
              </div>

              <div>
                <label className={labelClass}>نوع آیکون</label>
                <select
                  className={inputClass}
                  value={methodForm.icon}
                  onChange={(e) =>
                    updateMethodField("icon", e.target.value)
                  }
                >
                  {iconOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className={labelClass}>توضیحات</label>
                <textarea
                  rows={2}
                  className={inputClass}
                  value={methodForm.description}
                  onChange={(e) =>
                    updateMethodField("description", e.target.value)
                  }
                  placeholder="توضیح کوتاهی درباره این راه ارتباطی"
                />
              </div>

              <div className="md:col-span-2">
                <label className={labelClass}>لینک یا آدرس *</label>
                <input
                  className={inputClass}
                  value={methodForm.link}
                  onChange={(e) =>
                    updateMethodField("link", e.target.value)
                  }
                  placeholder="https://..."
                  required
                  dir="ltr"
                />
              </div>

              <div>
                <label className={labelClass}>متن دکمه</label>
                <input
                  className={inputClass}
                  value={methodForm.button_text}
                  onChange={(e) =>
                    updateMethodField("button_text", e.target.value)
                  }
                  placeholder="ارتباط با ما"
                />
              </div>

              <div>
                <label className={labelClass}>ترتیب نمایش</label>
                <input
                  type="number"
                  className={inputClass}
                  value={methodForm.sort_order}
                  onChange={(e) =>
                    updateMethodField("sort_order", Number(e.target.value))
                  }
                />
              </div>
            </div>

            <label className="flex items-center gap-3 text-sm text-[#5F5050]">
              <input
                type="checkbox"
                checked={methodForm.is_active}
                onChange={(e) =>
                  updateMethodField("is_active", e.target.checked)
                }
                className="h-4 w-4 accent-[#C98F92]"
              />
              نمایش این راه ارتباطی در سایت
            </label>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={savingMethod}
                className="inline-flex items-center gap-2 rounded-xl bg-[#C98F92] px-6 py-3 text-sm font-medium text-white hover:bg-[#A9686C] disabled:opacity-50"
              >
                <FiSave />
                {savingMethod ? "در حال ذخیره..." : "ذخیره راه ارتباطی"}
              </button>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border border-[#E9DAD5] px-6 py-3 text-sm text-[#857676]"
              >
                انصراف
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default AdminContact;
