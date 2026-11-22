
import { useEffect, useState } from "react";

const API = "http://localhost:5000/api";

function AdminProfile() {
  const [admin, setAdmin] = useState(null);
  const [fullName, setFullName] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const token = localStorage.getItem("adminToken");

  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await fetch(`${API}/admin/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "دریافت اطلاعات مدیر ناموفق بود");
        }

        setAdmin(data.admin);
        setFullName(data.admin.full_name || "");

        const permissionsResponse = await fetch(
          `${API}/admin/me/permissions`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const permissionsData = await permissionsResponse.json();

        if (!permissionsResponse.ok || !permissionsData.success) {
          throw new Error(
            permissionsData.message || "دریافت دسترسی‌ها ناموفق بود"
          );
        }

        setPermissions(permissionsData.permissions);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [token]);

  async function saveProfile(e) {
    e.preventDefault();
    setMessage("");
    setError("");

    try {
      setSaving(true);

      const response = await fetch(`${API}/admin/me`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ fullName }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "ذخیره اطلاعات ناموفق بود");
      }

      setAdmin(data.admin);
      setMessage("اطلاعات حساب با موفقیت ذخیره شد.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(e) {
    e.preventDefault();
    setMessage("");
    setError("");

    if (newPassword.length < 8) {
      setError("رمز جدید باید حداقل ۸ کاراکتر باشد.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("تکرار رمز جدید با رمز عبور مطابقت ندارد.");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch(`${API}/admin/me/password`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "تغییر رمز عبور ناموفق بود");
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setMessage("رمز عبور با موفقیت تغییر کرد.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function logout() {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminInfo");
    window.location.href = "/admin/login";
  }

  if (loading) {
    return <div className="p-8 text-center">در حال دریافت اطلاعات...</div>;
  }

  if (!admin) {
    return (
      <div className="p-8 text-center text-red-600">
        {error || "اطلاعات حساب دریافت نشد."}
      </div>
    );
  }

  const roleNames = {
    super_admin: "مدیر ارشد",
    admin: "مدیر",
    inventory_manager: "مدیر انبار",
  };

  return (
    <div dir="rtl" className="space-y-6 text-[#573d48]">
      <div>
        <h1 className="text-2xl font-bold">حساب شخصی مدیر</h1>
        <p className="mt-2 text-sm text-[#967b85]">
          مشاهده و ویرایش اطلاعات حساب کاربری
        </p>
      </div>

      {message && (
        <div className="rounded-xl bg-green-50 p-4 text-green-700">
          {message}
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-red-50 p-4 text-red-600">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#f0dce3] bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-bold">اطلاعات حساب</h2>

          <div className="mb-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#fff5f7] p-4">
              <p className="text-xs text-[#967b85]">نام کاربری</p>
              <p className="mt-2 font-bold">{admin.username}</p>
            </div>

            <div className="rounded-xl bg-[#fff5f7] p-4">
              <p className="text-xs text-[#967b85]">نقش</p>
              <p className="mt-2 font-bold">
                {roleNames[admin.role] || admin.role}
              </p>
            </div>
          </div>

          <form onSubmit={saveProfile} className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-semibold">
                نام و نام خانوادگی
              </label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full rounded-xl border border-[#ead5dd] bg-[#fffafb] px-4 py-3 outline-none focus:border-[#c77d98]"
                placeholder="نام و نام خانوادگی"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-[#bd7892] px-4 py-3 font-bold text-white transition hover:bg-[#a9637e] disabled:opacity-50"
            >
              {saving ? "در حال ذخیره..." : "ذخیره تغییرات"}
            </button>
          </form>

          <div className="mt-5 border-t border-[#f0e1e6] pt-4 text-sm">
            <p className="text-[#967b85]">آخرین ورود</p>
            <p className="mt-1 font-semibold">
              {admin.last_login
                ? new Date(admin.last_login).toLocaleString("fa-IR")
                : "ثبت نشده"}
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-[#f0dce3] bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-bold">تغییر رمز عبور</h2>

          <form onSubmit={changePassword} className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-semibold">
                رمز عبور فعلی
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                autoComplete="current-password"
                className="w-full rounded-xl border border-[#ead5dd] bg-[#fffafb] px-4 py-3 outline-none focus:border-[#c77d98]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                رمز عبور جدید
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={8}
                autoComplete="new-password"
                className="w-full rounded-xl border border-[#ead5dd] bg-[#fffafb] px-4 py-3 outline-none focus:border-[#c77d98]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                تکرار رمز عبور جدید
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                autoComplete="new-password"
                className="w-full rounded-xl border border-[#ead5dd] bg-[#fffafb] px-4 py-3 outline-none focus:border-[#c77d98]"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-[#bd7892] px-4 py-3 font-bold text-white transition hover:bg-[#a9637e] disabled:opacity-50"
            >
              {saving ? "در حال انجام..." : "تغییر رمز عبور"}
            </button>
          </form>
        </section>
      </div>

      {/* سطح دسترسی‌ها */}
      <section className="rounded-2xl border border-[#f0dce3] bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-bold">سطح دسترسی‌ها</h2>

        {permissions === "all" ? (
          <div className="rounded-xl bg-[#fff5f7] p-4">
            <p className="font-bold text-[#a9637e]">
              دسترسی کامل مدیر ارشد
            </p>
            <p className="mt-2 text-sm text-[#967b85]">
              شما به تمام بخش‌های پنل مدیریت دسترسی دارید.
            </p>
          </div>
        ) : Array.isArray(permissions) && permissions.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {permissions.map((permission) => (
              <div
                key={permission.id}
                className="rounded-xl bg-[#fff5f7] p-4"
              >
                <p className="font-semibold">{permission.title}</p>
                <p className="mt-1 text-xs text-[#967b85]">
                  {permission.section}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[#967b85]">
            دسترسی ثبت‌شده‌ای برای این حساب وجود ندارد.
          </p>
        )}
      </section>

      <div className="rounded-2xl border border-[#f0dce3] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-bold">خروج از حساب</h2>
            <p className="mt-1 text-sm text-[#967b85]">
              برای خروج از پنل مدیریت از این گزینه استفاده کنید.
            </p>
          </div>

          <button
            onClick={logout}
            className="rounded-xl border border-red-200 px-5 py-3 font-bold text-red-600 transition hover:bg-red-50"
          >
            خروج از حساب
          </button>
        </div>
      </div>
    </div>
  );
}

export default AdminProfile;
