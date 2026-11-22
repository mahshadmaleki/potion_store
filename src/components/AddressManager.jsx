
import { useEffect, useState } from "react";
import {
  FiMapPin,
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiCheck,
  FiX,
} from "react-icons/fi";
import { useAuth } from "../context/AuthContext";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const emptyAddress = {
  title: "",
  fullName: "",
  phone: "",
  province: "",
  city: "",
  postalCode: "",
  address: "",
};

function AddressManager() {
  const { user } = useAuth();

  const [addresses, setAddresses] = useState([]);
  const [form, setForm] = useState(emptyAddress);
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const token = user?.token;

  async function request(url, options = {}) {
    const response = await fetch(`${API_URL}${url}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.body
          ? { "Content-Type": "application/json" }
          : {}),
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || data.success === false) {
      throw new Error(data.message || "عملیات انجام نشد.");
    }

    return data;
  }

  function normalizeAddress(item) {
    return {
      id: item.id,
      title: item.title || "آدرس من",
      fullName: item.recipient_name || "",
      phone: item.recipient_phone || "",
      province: item.province || "",
      city: item.city || "",
      postalCode: item.postal_code || "",
      address: item.full_address || "",
      plaque: item.plaque || "",
      unit: item.unit || "",
      isDefault: item.is_default,
    };
  }

  async function fetchAddresses() {
    try {
      setLoading(true);
      setError("");

      const data = await request("/api/addresses");

      setAddresses(
        Array.isArray(data.addresses)
          ? data.addresses.map(normalizeAddress)
          : []
      );
    } catch (err) {
      setError(err.message || "دریافت آدرس‌ها ناموفق بود.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    fetchAddresses();
  }, [token]);

  function openNewForm() {
    setForm({ ...emptyAddress });
    setEditingId(null);
    setFormOpen(true);
  }

  function openEditForm(address) {
    setForm({ ...emptyAddress, ...address });
    setEditingId(address.id);
    setFormOpen(true);
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    try {
      const payload = {
        recipient_name: form.fullName.trim(),
        recipient_phone: form.phone.trim(),
        province: form.province.trim(),
        city: form.city.trim(),
        postal_code: form.postalCode.trim(),
        full_address: form.address.trim(),
        plaque: form.plaque || null,
        unit: form.unit || null,
      };

      if (editingId) {
        await request(`/api/addresses/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await request("/api/addresses", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      setForm({ ...emptyAddress });
      setEditingId(null);
      setFormOpen(false);

      await fetchAddresses();
    } catch (err) {
      alert(err.message || "ثبت آدرس انجام نشد.");
    }
  }

  async function deleteAddress(id) {
    if (!window.confirm("از حذف این آدرس مطمئنی؟")) return;

    try {
      await request(`/api/addresses/${id}`, {
        method: "DELETE",
      });

      await fetchAddresses();
    } catch (err) {
      alert(err.message || "حذف آدرس انجام نشد.");
    }
  }

  async function setDefaultAddress(id) {
    try {
      await request(`/api/addresses/${id}/default`, {
        method: "PATCH",
      });

      await fetchAddresses();
    } catch (err) {
      alert(err.message || "تغییر آدرس پیش‌فرض انجام نشد.");
    }
  }

  const inputClass =
    "w-full rounded-xl border border-[#E9DAD5] bg-white px-4 py-3 text-sm text-[#3B3030] outline-none transition placeholder:text-[#B7A6A3] focus:border-[#C98F92]";

  return (
    <section className="rounded-3xl border border-[#E9DAD5] bg-white p-5 md:p-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F9E9E8] text-[#A9686C]">
            <FiMapPin size={21} />
          </div>
          <div>
            <h2 className="font-bold text-[#3B3030]">آدرس‌های من</h2>
            <p className="mt-1 text-xs text-[#857676]">
              آدرس‌های ارسال سفارش‌هایت را مدیریت کن.
            </p>
          </div>
        </div>

        {!formOpen && (
          <button
            type="button"
            onClick={openNewForm}
            className="flex items-center gap-2 rounded-xl bg-[#C98F92] px-4 py-3 text-sm text-white transition hover:bg-[#A9686C]"
          >
            <FiPlus size={17} />
            افزودن آدرس
          </button>
        )}
      </div>

      {formOpen && (
        <form onSubmit={handleSubmit} className="mt-6">
          <div className="mb-5 flex items-center justify-between">
            <h3 className="font-semibold text-[#3B3030]">
              {editingId ? "ویرایش آدرس" : "ثبت آدرس جدید"}
            </h3>

            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="بستن فرم"
              className="rounded-full p-2 text-[#857676] hover:bg-[#FFF9F5]"
            >
              <FiX size={19} />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm text-[#3B3030]">
              عنوان آدرس
              <input
                className={`${inputClass} mt-2`}
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="مثلاً خانه یا محل کار"
                required
              />
            </label>

            <label className="text-sm text-[#3B3030]">
              نام و نام خانوادگی گیرنده
              <input
                className={`${inputClass} mt-2`}
                name="fullName"
                value={form.fullName}
                onChange={handleChange}
                placeholder="نام گیرنده"
                autoComplete="name"
                required
              />
            </label>

            <label className="text-sm text-[#3B3030]">
              شماره موبایل گیرنده
              <input
                className={`${inputClass} mt-2`}
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="09xxxxxxxxx"
                type="tel"
                autoComplete="tel"
                dir="ltr"
                required
                pattern="09[0-9]{9}"
                title="شماره موبایل باید با 09 شروع شود و 11 رقم باشد."
              />
            </label>

            <label className="text-sm text-[#3B3030]">
              استان
              <input
                className={`${inputClass} mt-2`}
                name="province"
                value={form.province}
                onChange={handleChange}
                placeholder="نام استان"
                required
              />
            </label>

            <label className="text-sm text-[#3B3030]">
              شهر
              <input
                className={`${inputClass} mt-2`}
                name="city"
                value={form.city}
                onChange={handleChange}
                placeholder="نام شهر"
                required
              />
            </label>

            <label className="text-sm text-[#3B3030]">
              کد پستی
              <input
                className={`${inputClass} mt-2`}
                name="postalCode"
                value={form.postalCode}
                onChange={handleChange}
                placeholder="کد پستی ۱۰ رقمی"
                inputMode="numeric"
                dir="ltr"
                required
                pattern="[0-9]{10}"
                title="کد پستی باید ۱۰ رقم باشد."
              />
            </label>

            <label className="text-sm text-[#3B3030] sm:col-span-2">
              آدرس کامل
              <textarea
                className={`${inputClass} mt-2 min-h-24 resize-y`}
                name="address"
                value={form.address}
                onChange={handleChange}
                placeholder="خیابان، کوچه، پلاک، واحد و سایر جزئیات"
                autoComplete="street-address"
                required
                rows={3}
              />
            </label>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="submit"
              className="flex items-center gap-2 rounded-xl bg-[#C98F92] px-5 py-3 text-sm text-white transition hover:bg-[#A9686C]"
            >
              <FiCheck size={17} />
              {editingId ? "ذخیره تغییرات" : "ثبت آدرس"}
            </button>

            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-[#E9DAD5] px-5 py-3 text-sm text-[#857676] hover:bg-[#FFF9F5]"
            >
              انصراف
            </button>
          </div>
        </form>
      )}

      <div className="mt-6 space-y-4">
        {loading ? (
          <p className="py-8 text-center text-sm text-[#857676]">
            در حال دریافت آدرس‌ها...
          </p>
        ) : error ? (
          <p className="py-8 text-center text-sm text-red-600">
            {error}
          </p>
        ) : addresses.length === 0 && !formOpen ? (
          <div className="rounded-2xl border border-dashed border-[#E9DAD5] px-4 py-10 text-center">
            <FiMapPin className="mx-auto text-[#C98F92]" size={30} />
            <p className="mt-3 font-medium text-[#3B3030]">
              هنوز آدرسی ثبت نکرده‌ای
            </p>
            <p className="mt-2 text-sm text-[#857676]">
              اولین آدرس خودت را اضافه کن تا برای خریدهای بعدی آماده باشد.
            </p>
          </div>
        ) : (
          addresses.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-[#E9DAD5] p-4 md:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <FiMapPin className="shrink-0 text-[#C98F92]" size={19} />
                  <h3 className="font-semibold text-[#3B3030]">
                    {item.title}
                  </h3>

                  {item.isDefault && (
                    <span className="rounded-full bg-[#F9E9E8] px-2.5 py-1 text-xs text-[#A9686C]">
                      پیش‌فرض
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => openEditForm(item)}
                    className="flex items-center gap-1 text-xs text-[#A9686C] hover:text-[#3B3030]"
                  >
                    <FiEdit2 size={14} />
                    ویرایش
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteAddress(item.id)}
                    className="flex items-center gap-1 text-xs text-red-500 hover:text-red-700"
                  >
                    <FiTrash2 size={14} />
                    حذف
                  </button>
                </div>
              </div>

              <p className="mt-3 text-sm text-[#3B3030]">
                {item.fullName} — <span dir="ltr">{item.phone}</span>
              </p>

              <p className="mt-2 text-sm leading-7 text-[#857676]">
                {item.province}، {item.city}، {item.address}
              </p>

              <p className="mt-2 text-xs text-[#857676]">
                کد پستی: <span dir="ltr">{item.postalCode}</span>
              </p>

              {!item.isDefault && (
                <button
                  type="button"
                  onClick={() => setDefaultAddress(item.id)}
                  className="mt-4 rounded-lg border border-[#E9DAD5] px-3 py-2 text-xs text-[#A9686C] transition hover:bg-[#FFF9F5]"
                >
                  انتخاب به‌عنوان آدرس پیش‌فرض
                </button>
              )}
            </article>
          ))
        )}
      </div>
    </section>
  );
}

export default AddressManager;
