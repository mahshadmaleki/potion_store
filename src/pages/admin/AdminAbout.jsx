
import { useEffect, useRef, useState } from "react";

const API = "http://localhost:5000/api";

const initialForm = {
  welcome_text: "WELCOME TO POSHEN",
  intro_title: "درباره پوشن",
  intro_description: "پوشن، برای لحظه‌هایی که می‌خواهی در خانه راحت باشی، آرامش رو تجربه کنی و از خودت بیشتر مراقبت کنی.",
  image: null,
  story_title: "زیبایی در کنار آرامش",
  story_paragraph_1: "ما در پوشن باور داریم که لباس‌های راحتی فقط برای خانه نیستند؛ بخشی از لحظه‌های خوب و آرام زندگی ما هستند. هدف ما این است که انتخاب لباس خواب و لباس راحتی، تجربه‌ای دلنشین و لذت‌بخش باشد.",
  story_paragraph_2: "دوست داریم وقتی از پوشن خرید می‌کنی، انتخابی متناسب با سلیقه و نیازت داشته باشی و در لحظه‌های استراحتت احساس راحتی کنی.",
  values_title: "دنیای پوشن",
  value_1_title: "راحتی",
  value_1_description: "انتخاب لباس‌هایی برای لحظه‌های استراحت و آرامش.",
  value_2_title: "سادگی",
  value_2_description: "زیبایی در جزئیات و انتخاب‌های ساده و دوست‌داشتنی.",
  value_3_title: "حس خوب",
  value_3_description: "اهمیت دادن به خودت، حتی در ساده‌ترین لحظه‌های روز.",
  final_title: "با پوشن بیشتر آشنا شو",
  final_description: "مجموعه محصولات ما رو ببین و انتخابت رو پیدا کن.",
  button_text: "مشاهده محصولات",
};

function AdminAbout() {
  const token = localStorage.getItem("adminToken");
  const fileInputRef = useRef(null);

  const [form, setForm] = useState(initialForm);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadAbout() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API}/about`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "خطا در دریافت اطلاعات");
      }

      if (data.about) {
        const saved = data.about;

        setForm({
          ...initialForm,
          welcome_text: saved.welcome_text ?? initialForm.welcome_text,
          intro_title: saved.intro_title ?? initialForm.intro_title,
          intro_description: saved.intro_description ?? initialForm.intro_description,
          image: saved.image || null,
          story_title: saved.story_title ?? initialForm.story_title,
          story_paragraph_1: saved.story_paragraph_1 ?? initialForm.story_paragraph_1,
          story_paragraph_2: saved.story_paragraph_2 ?? initialForm.story_paragraph_2,
          values_title: saved.values_title ?? initialForm.values_title,
          value_1_title: saved.value_1_title ?? initialForm.value_1_title,
          value_1_description: saved.value_1_description ?? initialForm.value_1_description,
          value_2_title: saved.value_2_title ?? initialForm.value_2_title,
          value_2_description: saved.value_2_description ?? initialForm.value_2_description,
          value_3_title: saved.value_3_title ?? initialForm.value_3_title,
          value_3_description: saved.value_3_description ?? initialForm.value_3_description,
          final_title: saved.final_title ?? initialForm.final_title,
          final_description: saved.final_description ?? initialForm.final_description,
          button_text: saved.button_text ?? initialForm.button_text,
        });

        setPreview(saved.image || "");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAbout();
  }, []);

  function updateField(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("لطفاً یک فایل تصویری انتخاب کن.");
      return;
    }

    try {
      setUploading(true);
      setError("");
      setMessage("");

      const formData = new FormData();
      formData.append("images", file);

      const response = await fetch(`${API}/admin/upload`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "خطا در بارگذاری تصویر");
      }

      const uploadedImage = data.images?.[0]?.url;

      if (!uploadedImage) {
        throw new Error("آدرس تصویر از سرور دریافت نشد.");
      }

      updateField("image", uploadedImage);
      setPreview(uploadedImage);
      setMessage("تصویر با موفقیت بارگذاری شد.");
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await fetch(`${API}/admin/about`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "خطا در ذخیره اطلاعات");
      }

      setForm((previous) => ({
        ...previous,
        ...data.about,
        image: data.about.image || null,
      }));

      setPreview(data.about.image || "");
      setMessage("تمام بخش‌های صفحه درباره ما با موفقیت ذخیره شدند.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function Field({ label, name, multiline = false, rows = 3 }) {
    return (
      <div>
        <label className="mb-2 block text-sm font-bold">{label}</label>
        {multiline ? (
          <textarea
            rows={rows}
            value={form[name] ?? ""}
            onChange={(e) => updateField(name, e.target.value)}
            className="w-full resize-y rounded-xl border border-[#ead5dd] bg-[#fffafb] px-4 py-3 leading-8 outline-none focus:border-[#c77d98]"
          />
        ) : (
          <input
            type="text"
            value={form[name] ?? ""}
            onChange={(e) => updateField(name, e.target.value)}
            className="w-full rounded-xl border border-[#ead5dd] bg-[#fffafb] px-4 py-3 outline-none focus:border-[#c77d98]"
          />
        )}
      </div>
    );
  }

  function Section({ title, description, children }) {
    return (
      <section className="space-y-5 rounded-2xl border border-[#f0dce3] bg-white p-5 shadow-sm md:p-6">
        <div className="border-b border-[#f0e1e6] pb-4">
          <h2 className="text-lg font-bold text-[#a9637e]">{title}</h2>
          {description && (
            <p className="mt-1 text-xs text-[#967b85]">{description}</p>
          )}
        </div>
        {children}
      </section>
    );
  }

  if (loading) {
    return (
      <div className="rounded-2xl bg-white p-8 text-center text-[#806b70]">
        در حال دریافت اطلاعات درباره ما...
      </div>
    );
  }

  return (
    <div dir="rtl" className="space-y-6 text-[#573d48]">
      <div>
        <h1 className="text-2xl font-bold">ویرایش صفحه درباره ما</h1>
        <p className="mt-2 text-sm text-[#967b85]">
          تمام قسمت‌های صفحه درباره ما را از این بخش مدیریت کن.
        </p>
      </div>

      {message && (
        <div className="rounded-xl bg-green-50 p-4 text-sm text-green-700">
          {message}
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Section title="۱. معرفی اولیه" description="بخش بالایی صفحه درباره ما">
          <Field label="متن انگلیسی بالای عنوان" name="welcome_text" />
          <Field label="عنوان اصلی صفحه" name="intro_title" />
          <Field label="توضیحات معرفی" name="intro_description" multiline rows={4} />

          <div>
            <label className="mb-3 block text-sm font-bold">تصویر معرفی</label>

            {preview && (
              <img
                src={preview.startsWith("http") ? preview : `http://localhost:5000${preview}`}
                alt="تصویر معرفی"
                className="mb-4 max-h-72 w-full rounded-xl border border-[#f0dce3] bg-[#fffafb] object-contain"
              />
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="rounded-xl border border-[#ead5dd] px-5 py-3 text-sm font-bold text-[#a9637e] hover:bg-[#fff5f7] disabled:opacity-50"
              >
                {uploading ? "در حال بارگذاری..." : "انتخاب تصویر"}
              </button>

              {preview && (
                <button
                  type="button"
                  onClick={() => {
                    updateField("image", null);
                    setPreview("");
                  }}
                  className="rounded-xl border border-red-100 px-5 py-3 text-sm font-bold text-red-500 hover:bg-red-50"
                >
                  حذف تصویر
                </button>
              )}
            </div>
          </div>
        </Section>

        <Section title="۲. زیبایی در کنار آرامش">
          <Field label="عنوان بخش" name="story_title" />
          <Field label="پاراگراف اول" name="story_paragraph_1" multiline rows={5} />
          <Field label="پاراگراف دوم" name="story_paragraph_2" multiline rows={5} />
        </Section>

        <Section title="۳. دنیای پوشن" description="عنوان بخش و سه کارت معرفی">
          <Field label="عنوان بخش" name="values_title" />

          <div className="grid gap-5 md:grid-cols-3">
            <div className="space-y-3 rounded-xl bg-[#fff5f7] p-4">
              <h3 className="font-bold text-[#a9637e]">کارت اول</h3>
              <Field label="عنوان" name="value_1_title" />
              <Field label="توضیحات" name="value_1_description" multiline />
            </div>

            <div className="space-y-3 rounded-xl bg-[#fff5f7] p-4">
              <h3 className="font-bold text-[#a9637e]">کارت دوم</h3>
              <Field label="عنوان" name="value_2_title" />
              <Field label="توضیحات" name="value_2_description" multiline />
            </div>

            <div className="space-y-3 rounded-xl bg-[#fff5f7] p-4">
              <h3 className="font-bold text-[#a9637e]">کارت سوم</h3>
              <Field label="عنوان" name="value_3_title" />
              <Field label="توضیحات" name="value_3_description" multiline />
            </div>
          </div>
        </Section>

        <Section title="۴. بخش پایانی">
          <Field label="عنوان پایانی" name="final_title" />
          <Field label="توضیحات پایانی" name="final_description" multiline />
          <Field label="متن دکمه مشاهده محصولات" name="button_text" />
        </Section>

        <div className="flex flex-wrap gap-3 rounded-2xl border border-[#f0dce3] bg-white p-5">
          <button
            type="submit"
            disabled={saving || uploading}
            className="rounded-xl bg-[#bd7892] px-7 py-3 font-bold text-white transition hover:bg-[#a9637e] disabled:opacity-50"
          >
            {saving ? "در حال ذخیره..." : "ذخیره تمام تغییرات"}
          </button>

          <button
            type="button"
            onClick={loadAbout}
            disabled={saving || uploading}
            className="rounded-xl border border-[#ead5dd] px-6 py-3 font-semibold text-[#806b70] hover:bg-[#fff5f7]"
          >
            بازخوانی اطلاعات
          </button>
        </div>
      </form>
    </div>
  );
}

export default AdminAbout;
