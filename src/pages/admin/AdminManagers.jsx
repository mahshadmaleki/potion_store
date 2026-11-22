
import { useEffect, useState } from "react";

const API = "http://localhost:5000/api";

function AdminManagers() {
  const token = localStorage.getItem("adminToken");

  const [managers, setManagers] = useState([]);
  const [allPermissions, setAllPermissions] = useState([]);
  const [selectedPermissions, setSelectedPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [editingManager, setEditingManager] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    username: "",
    password: "",
    fullName: "",
    role: "admin",
  });

  const roleNames = {
    super_admin: "مدیر ارشد",
    admin: "مدیر",
    inventory_manager: "مدیر انبار",
  };

  async function apiRequest(url, options = {}) {
    const response = await fetch(`${API}${url}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });

    const data = await response.json();

    if (!response.ok || data.success === false) {
      throw new Error(data.message || "خطا در ارتباط با سرور");
    }

    return data;
  }

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [managerData, permissionData] = await Promise.all([
        apiRequest("/admin/managers"),
        apiRequest("/admin/permissions"),
      ]);

      setManagers(managerData.managers || []);
      setAllPermissions(permissionData.permissions || []);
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
      username: "",
      password: "",
      fullName: "",
      role: "admin",
    });
    setSelectedPermissions([]);
    setEditingManager(null);
    setShowForm(false);
  }

  function togglePermission(permissionKey) {
    setSelectedPermissions((previous) =>
      previous.includes(permissionKey)
        ? previous.filter((item) => item !== permissionKey)
        : [...previous, permissionKey]
    );
  }

  function openCreateForm() {
    resetForm();
    setShowForm(true);
    setMessage("");
    setError("");
  }

  async function openEditForm(manager) {
    try {
      setError("");
      setMessage("");

      const data = await apiRequest(
        `/admin/managers/${manager.id}/permissions`
      );

      setEditingManager(manager);

      setForm({
        username: manager.username || "",
        password: "",
        fullName: manager.full_name || "",
        role: manager.role || "admin",
      });

      setSelectedPermissions(
        (data.permissions || []).map(
          (permission) => permission.permission_key
        )
      );

      setShowForm(true);
    } catch (err) {
      setError(err.message);
    }
  }

  async function saveManager(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      if (editingManager) {
        await apiRequest(`/admin/managers/${editingManager.id}`, {
          method: "PUT",
          body: JSON.stringify({
            username: form.username,
            fullName: form.fullName,
          }),
        });

        await apiRequest(
          `/admin/managers/${editingManager.id}/permissions`,
          {
            method: "PUT",
            body: JSON.stringify({
              permissions: selectedPermissions,
            }),
          }
        );

        setMessage("اطلاعات و دسترسی‌های مدیر با موفقیت ویرایش شد.");
      } else {
        if (form.password.length < 8) {
          throw new Error("رمز عبور باید حداقل ۸ کاراکتر باشد.");
        }

        const data = await apiRequest("/admin/managers", {
          method: "POST",
          body: JSON.stringify({
            username: form.username,
            password: form.password,
            fullName: form.fullName,
            role: form.role,
          }),
        });

        const newManager = data.manager;

        if (newManager?.id) {
          await apiRequest(
            `/admin/managers/${newManager.id}/permissions`,
            {
              method: "PUT",
              body: JSON.stringify({
                permissions: selectedPermissions,
              }),
            }
          );
        }

        setMessage("حساب مدیر جدید با موفقیت ساخته شد.");
      }

      resetForm();
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function deactivateManager(manager) {
    const confirmed = window.confirm(
      `آیا از غیرفعال کردن حساب ${manager.username} مطمئن هستید؟`
    );

    if (!confirmed) return;

    try {
      setError("");
      setMessage("");

      await apiRequest(
        `/admin/managers/${manager.id}/deactivate`,
        {
          method: "PATCH",
        }
      );

      setMessage("حساب مدیر غیرفعال شد.");
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  const permissionGroups = allPermissions.reduce((groups, permission) => {
    const section = permission.section || "سایر دسترسی‌ها";

    if (!groups[section]) {
      groups[section] = [];
    }

    groups[section].push(permission);
    return groups;
  }, {});

  if (loading) {
    return (
      <div className="rounded-2xl bg-white p-8 text-center text-[#806b70]">
        در حال دریافت اطلاعات مدیران...
      </div>
    );
  }

  return (
    <div dir="rtl" className="space-y-6 text-[#573d48]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">مدیران و دسترسی‌ها</h1>
          <p className="mt-2 text-sm text-[#967b85]">
            ساخت حساب مدیر و مدیریت سطح دسترسی کاربران پنل
          </p>
        </div>

        <button
          onClick={openCreateForm}
          className="rounded-xl bg-[#bd7892] px-5 py-3 font-bold text-white transition hover:bg-[#a9637e]"
        >
          + افزودن مدیر جدید
        </button>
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

      {showForm && (
        <section className="rounded-2xl border border-[#f0dce3] bg-white p-6 shadow-sm">
          <div className="mb-6 flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold">
              {editingManager ? "ویرایش مدیر" : "ساخت حساب مدیر جدید"}
            </h2>

            <button
              type="button"
              onClick={resetForm}
              className="text-xl text-[#967b85]"
            >
              ×
            </button>
          </div>

          <form onSubmit={saveManager} className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  نام و نام خانوادگی
                </label>
                <input
                  required
                  value={form.fullName}
                  onChange={(e) =>
                    setForm({ ...form, fullName: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#ead5dd] bg-[#fffafb] px-4 py-3 outline-none focus:border-[#c77d98]"
                  placeholder="نام مدیر"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  نام کاربری
                </label>
                <input
                  required
                  value={form.username}
                  onChange={(e) =>
                    setForm({ ...form, username: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#ead5dd] bg-[#fffafb] px-4 py-3 outline-none focus:border-[#c77d98]"
                  placeholder="نام کاربری"
                />
              </div>

              {!editingManager && (
                <>
                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      رمز عبور
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={form.password}
                      onChange={(e) =>
                        setForm({ ...form, password: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#ead5dd] bg-[#fffafb] px-4 py-3 outline-none focus:border-[#c77d98]"
                      placeholder="حداقل ۸ کاراکتر"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      نقش مدیر
                    </label>
                    <select
                      value={form.role}
                      onChange={(e) =>
                        setForm({ ...form, role: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#ead5dd] bg-[#fffafb] px-4 py-3 outline-none focus:border-[#c77d98]"
                    >
                      <option value="admin">مدیر</option>
                      <option value="inventory_manager">مدیر انبار</option>
                    </select>
                  </div>
                </>
              )}
            </div>

            <div className="border-t border-[#f0e1e6] pt-5">
              <h3 className="mb-2 font-bold">تعیین دسترسی‌ها</h3>
              <p className="mb-5 text-sm text-[#967b85]">
                بخش‌هایی را که این مدیر اجازه دسترسی به آن‌ها را دارد انتخاب کن.
              </p>

              {Object.keys(permissionGroups).length === 0 ? (
                <p className="text-sm text-[#967b85]">
                  دسترسی‌ای برای نمایش وجود ندارد.
                </p>
              ) : (
                <div className="space-y-5">
                  {Object.entries(permissionGroups).map(
                    ([section, permissions]) => (
                      <div
                        key={section}
                        className="rounded-xl border border-[#f0dce3] p-4"
                      >
                        <h4 className="mb-3 font-bold text-[#a9637e]">
                          {section}
                        </h4>

                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          {permissions.map((permission) => (
                            <label
                              key={permission.id}
                              className="flex cursor-pointer items-center gap-2 rounded-lg bg-[#fff5f7] p-3 text-sm transition hover:bg-[#f9e9ed]"
                            >
                              <input
                                type="checkbox"
                                checked={selectedPermissions.includes(
                                  permission.permission_key
                                )}
                                onChange={() =>
                                  togglePermission(
                                    permission.permission_key
                                  )
                                }
                                className="h-4 w-4 accent-[#bd7892]"
                              />
                              <span>{permission.title}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-3 border-t border-[#f0e1e6] pt-5">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#bd7892] px-6 py-3 font-bold text-white transition hover:bg-[#a9637e] disabled:opacity-50"
              >
                {saving
                  ? "در حال ذخیره..."
                  : editingManager
                    ? "ذخیره تغییرات"
                    : "ساخت حساب مدیر"}
              </button>

              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-[#ead5dd] px-6 py-3 font-semibold text-[#806b70] hover:bg-[#fff5f7]"
              >
                انصراف
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="overflow-hidden rounded-2xl border border-[#f0dce3] bg-white shadow-sm">
        <div className="border-b border-[#f0e1e6] p-5">
          <h2 className="font-bold">فهرست مدیران</h2>
          <p className="mt-1 text-sm text-[#967b85]">
            تعداد حساب‌ها: {managers.length}
          </p>
        </div>

        {managers.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#967b85]">
            هنوز حساب مدیری ثبت نشده است.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-right text-sm">
              <thead className="bg-[#fff5f7] text-[#806b70]">
                <tr>
                  <th className="p-4">نام مدیر</th>
                  <th className="p-4">نام کاربری</th>
                  <th className="p-4">نقش</th>
                  <th className="p-4">وضعیت</th>
                  <th className="p-4">عملیات</th>
                </tr>
              </thead>

              <tbody>
                {managers.map((manager) => (
                  <tr
                    key={manager.id}
                    className="border-t border-[#f5e9ed]"
                  >
                    <td className="p-4 font-semibold">
                      {manager.full_name || "—"}
                    </td>

                    <td className="p-4">{manager.username}</td>

                    <td className="p-4">
                      {roleNames[manager.role] || manager.role}
                    </td>

                    <td className="p-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          manager.is_active
                            ? "bg-green-50 text-green-700"
                            : "bg-red-50 text-red-600"
                        }`}
                      >
                        {manager.is_active ? "فعال" : "غیرفعال"}
                      </span>
                    </td>

                    <td className="p-4">
                      {manager.role === "super_admin" ? (
                        <span className="text-xs text-[#967b85]">
                          مدیر ارشد
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => openEditForm(manager)}
                            className="rounded-lg bg-[#fff0f4] px-3 py-2 text-xs font-bold text-[#a9637e] hover:bg-[#f9e2e9]"
                          >
                            ویرایش و دسترسی‌ها
                          </button>

                          {manager.is_active && (
                            <button
                              onClick={() => deactivateManager(manager)}
                              className="rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-100"
                            >
                              غیرفعال کردن
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default AdminManagers;
