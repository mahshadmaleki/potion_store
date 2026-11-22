
import { useEffect, useState } from "react";
import {
  FiPlus,
  FiEdit2,
  FiPower,
  FiTag,
  FiX,
  FiImage,
} from "react-icons/fi";
import AdminHeaderSettings from "./AdminHeaderSettings";

const API = "http://localhost:5000/api";

const contentSections = [
  {
    id: "header",
    title: "هدر و لوگو",
    description: "مدیریت لوگو، نام فروشگاه و لینک‌های منوی اصلی",
    icon: "▤",
  },
  {
    id: "categories",
    title: "دسته‌بندی‌های صفحه اصلی",
    description: "مدیریت تصاویر، عنوان‌ها، لینک‌ها و تنظیمات نمایش دسته‌بندی‌ها",
    icon: "▦",
  },
  {
    id: "products",
    title: "محصولات صفحه اصلی",
    description: "مدیریت جدیدترین محصولات و پرفروش‌ترین‌ها",
    icon: "◇",
  },
  {
    id: "benefits",
    title: "چرا پُشن؟",
    description: "مدیریت عنوان، متن و مزیت‌های فروشگاه",
    icon: "♡",
  },
  {
    id: "instagram",
    title: "اینستاگرام",
    description: "مدیریت عنوان و آدرس صفحه",
    icon: "◎",
  },
  {
    id: "footer",
    title: "فوتر سایت",
    description: "مدیریت لوگو، توضیحات و اطلاعات تماس",
    icon: "▥",
  },
  {
    id: "appearance",
    title: "ظاهر کلی سایت",
    description: "مدیریت رنگ‌ها، فونت و پس‌زمینه سایت",
    icon: "◉",
  },
];

const emptyForm = {
  name: "",
  slug: "",
  description: "",
  image_url: "",
};

const defaultProductSections = {
  latest: {
    is_active: true,
    title: "جدیدترین محصولات",
    product_limit: 10,
    view_all_link: "/products",
  },
  bestsellers: {
    is_active: true,
    title: "پرفروش‌ترین‌ها",
    product_limit: 10,
    view_all_link: "/products?sort=bestsellers",
  },
};

const emptyBenefitForm = {
  title: "",
  description: "",
  icon: "truck",
  sort_order: 1,
  is_active: true,
};

const defaultInstagramSettings = {
  is_active: true,
  title: "ما رو در اینستاگرام دنبال کنید",
  description: "جدیدترین محصولات و تخفیف‌های Poshen رو از دست نده",
  button_label: "@poshen.store",
  link_url: "https://instagram.com/poshen.store",
};

const defaultFooterSettings = {
  brand_name: "Poshen",
  brand_description: "زیبایی و آرامش را به لحظه‌های استراحتت بیاور.",
  quick_links_title: "دسترسی سریع",
  quick_links: [
    { label: "خانه", url: "/" },
    { label: "فروشگاه", url: "/products" },
    { label: "علاقه‌مندی‌ها", url: "/wishlist" },
    { label: "سبد خرید", url: "/cart" },
  ],
  support_title: "پشتیبانی",
  support_links: [
    { label: "سؤالات متداول", url: "/faq" },
    { label: "روش ارسال", url: "/shipping" },
    { label: "شرایط بازگشت", url: "/returns" },
    { label: "تماس با ما", url: "/contact" },
  ],
  instagram_text: "ما را در اینستاگرام دنبال کنید",
  instagram_username: "@poshen.store",
  instagram_url: "https://instagram.com/poshen.store",
};

const defaultAppearanceSettings = {
  primary_color: "#3B3030",
  secondary_color: "#E9DAD5",
  accent_color: "#C98F92",
  background_color: "#FFFFFF",
  text_color: "#3B3030",
  font_family: "Vazirmatn",
  border_radius: "12px",
};


function AdminSiteContent() {
  const [activeSection, setActiveSection] = useState(null);

  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  const [settings, setSettings] = useState({
    circle_size: "medium",
    circle_gap: "medium",
  });

  const [productSections, setProductSections] = useState(
    defaultProductSections
  );

  const [benefitSettings, setBenefitSettings] = useState({
    is_active: true,
    eyebrow: "POSHEN SERVICE",
    title: "چرا Poshen؟",
  });

  const [benefits, setBenefits] = useState([]);
  const [benefitForm, setBenefitForm] = useState(emptyBenefitForm);
  const [editingBenefitId, setEditingBenefitId] = useState(null);
  const [showBenefitForm, setShowBenefitForm] = useState(false);

  const [instagramSettings, setInstagramSettings] = useState(
    defaultInstagramSettings
  );

  const [footerSettings, setFooterSettings] = useState(
    defaultFooterSettings
  );

  const [appearanceSettings, setAppearanceSettings] = useState(
  defaultAppearanceSettings
);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const selectedSection = contentSections.find(
    (section) => section.id === activeSection
  );

  const token = localStorage.getItem("adminToken");

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };

  // دریافت دسته‌بندی‌ها
  async function loadCategories() {
    const response = await fetch(`${API}/admin/categories`, { headers });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "دریافت دسته‌بندی‌ها ناموفق بود");
    }

    setCategories(Array.isArray(data) ? data : data.categories || []);
  }

  // دریافت تنظیمات دسته‌بندی‌ها
  async function loadSettings() {
    const response = await fetch(`${API}/homepage/category-settings`);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "دریافت تنظیمات ناموفق بود");
    }

    setSettings(data.settings);
  }

  // دریافت تنظیمات محصولات صفحه اصلی
  async function loadProductSections() {
    const response = await fetch(
      `${API}/admin/homepage/product-sections`,
      { headers }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "دریافت تنظیمات محصولات ناموفق بود");
    }

    const updatedSections = { ...defaultProductSections };

    (data.sections || []).forEach((section) => {
      if (updatedSections[section.section_key]) {
        updatedSections[section.section_key] = {
          is_active: section.is_active,
          title: section.title,
          product_limit: Number(section.product_limit),
          view_all_link: section.view_all_link,
        };
      }
    });

    setProductSections(updatedSections);
  }

  // دریافت تنظیمات و مزیت‌های چرا پشن
  async function loadBenefits() {
    const response = await fetch(`${API}/admin/homepage/benefits`, {
      headers,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "دریافت مزیت‌ها ناموفق بود");
    }

    if (data.settings) {
      setBenefitSettings(data.settings);
    }

    setBenefits(Array.isArray(data.benefits) ? data.benefits : []);
  }

  // دریافت تنظیمات اینستاگرام
  async function loadInstagramSettings() {
    const response = await fetch(`${API}/homepage/instagram`);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "دریافت تنظیمات اینستاگرام ناموفق بود"
      );
    }

    if (data.settings) {
      setInstagramSettings({
        ...defaultInstagramSettings,
        ...data.settings,
      });
    }
  }

  // دریافت تنظیمات فوتر
  async function loadFooterSettings() {
    const response = await fetch(`${API}/homepage/footer`);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "دریافت تنظیمات فوتر ناموفق بود");
    }

    if (data.settings) {
      setFooterSettings({
        ...defaultFooterSettings,
        ...data.settings,
        quick_links: Array.isArray(data.settings.quick_links)
          ? data.settings.quick_links
          : defaultFooterSettings.quick_links,
        support_links: Array.isArray(data.settings.support_links)
          ? data.settings.support_links
          : defaultFooterSettings.support_links,
      });
    }
  }


  // دریافت تنظیمات ظاهر کلی سایت
async function loadAppearanceSettings() {
  const response = await fetch(`${API}/admin/appearance`, {
    headers,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "دریافت تنظیمات ظاهر ناموفق بود");
  }

  if (data.settings) {
    setAppearanceSettings({
      ...defaultAppearanceSettings,
      ...data.settings,
    });
  }
}


  // بارگذاری اطلاعات هنگام ورود به هر بخش
  useEffect(() => {
   if (
  activeSection !== "categories" &&
  activeSection !== "products" &&
  activeSection !== "benefits" &&
  activeSection !== "instagram" &&
  activeSection !== "footer" &&
  activeSection !== "appearance"
) {
  return;
}

    async function loadData() {
      try {
        setLoading(true);
        setError("");
        setSuccess("");

        if (activeSection === "categories") {
          await Promise.all([loadCategories(), loadSettings()]);
        }

        if (activeSection === "products") {
          await loadProductSections();
        }

        if (activeSection === "benefits") {
          await loadBenefits();
        }

        if (activeSection === "instagram") {
          await loadInstagramSettings();
        }

        if (activeSection === "footer") {
          await loadFooterSettings();
        }

        if (activeSection === "appearance") {
  await loadAppearanceSettings();
}

      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [activeSection]);

  // بازنشانی فرم دسته‌بندی
  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
    setSelectedImage(null);
    setImagePreview("");
  }

  // ویرایش دسته‌بندی
  function editCategory(category) {
    setEditingId(category.id);

    setForm({
      name: category.name || "",
      slug: category.slug || "",
      description: category.description || "",
      image_url: category.image_url || "",
    });

    setSelectedImage(null);

    setImagePreview(
      category.image_url
        ? category.image_url.startsWith("http")
          ? category.image_url
          : `${API.replace("/api", "")}${category.image_url}`
        : ""
    );

    setShowForm(true);
    setError("");
    setSuccess("");
  }

  // ذخیره دسته‌بندی
  async function saveCategory(e) {
    e.preventDefault();

    if (!form.name.trim() || !form.slug.trim()) {
      setError("نام و شناسه انگلیسی دسته‌بندی الزامی است.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const formData = new FormData();

      formData.append("name", form.name.trim());
      formData.append("slug", form.slug.trim());
      formData.append("description", form.description || "");

      if (selectedImage) {
        formData.append("image", selectedImage);
      } else if (editingId && form.image_url) {
        formData.append("image_url", form.image_url);
      }

      const response = await fetch(
        editingId
          ? `${API}/categories/${editingId}`
          : `${API}/categories`,
        {
          method: editingId ? "PUT" : "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const responseText = await response.text();
      let data = {};

      try {
        data = JSON.parse(responseText);
      } catch {
        throw new Error(
          `پاسخ سرور معتبر نیست. وضعیت: ${response.status} - ${responseText.slice(0, 300)}`
        );
      }

      if (!response.ok) {
        throw new Error(
          data.message || data.error || `خطای سرور: ${response.status}`
        );
      }

      resetForm();
      await loadCategories();

      setSuccess("دسته‌بندی با موفقیت ذخیره شد.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // فعال و غیرفعال کردن دسته‌بندی
  async function toggleCategory(category) {
    const action = category.is_active ? "غیرفعال" : "فعال";

    if (!window.confirm(`دسته‌بندی «${category.name}» ${action} شود؟`)) {
      return;
    }

    try {
      setError("");
      setSuccess("");

      const response = await fetch(
        category.is_active
          ? `${API}/categories/${category.id}`
          : `${API}/categories/${category.id}/activate`,
        {
          method: category.is_active ? "DELETE" : "PATCH",
          headers,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "تغییر وضعیت ناموفق بود");
      }

      await loadCategories();

      setSuccess("وضعیت دسته‌بندی تغییر کرد.");
    } catch (err) {
      setError(err.message);
    }
  }

  // ذخیره تنظیمات نمایش دسته‌بندی‌ها
  async function saveSettings() {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API}/admin/homepage/category-settings`,
        {
          method: "PUT",
          headers,
          body: JSON.stringify(settings),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "ذخیره تنظیمات ناموفق بود");
      }

      setSettings(data.settings);
      setSuccess("تنظیمات نمایش با موفقیت ذخیره شد.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function updateSetting(name, value) {
    setSettings((previous) => ({
      ...previous,
      [name]: value,
    }));

    setSuccess("");
  }

  // تغییر تنظیمات بخش محصولات
  function updateProductSection(sectionKey, field, value) {
    setProductSections((previous) => ({
      ...previous,
      [sectionKey]: {
        ...previous[sectionKey],
        [field]: value,
      },
    }));

    setSuccess("");
  }

  // ذخیره تنظیمات هر بخش محصولات
  async function saveProductSection(sectionKey) {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const section = productSections[sectionKey];
      const productLimit = Number(section.product_limit);

      if (
        !Number.isInteger(productLimit) ||
        productLimit < 1 ||
        productLimit > 50
      ) {
        throw new Error("تعداد محصولات باید عددی بین ۱ تا ۵۰ باشد.");
      }

      if (!section.title.trim()) {
        throw new Error("عنوان بخش نمی‌تواند خالی باشد.");
      }

      if (!section.view_all_link.trim()) {
        throw new Error("لینک مشاهده همه نمی‌تواند خالی باشد.");
      }

      const response = await fetch(
        `${API}/admin/homepage/product-sections/${sectionKey}`,
        {
          method: "PUT",
          headers,
          body: JSON.stringify({
            ...section,
            title: section.title.trim(),
            product_limit: productLimit,
            view_all_link: section.view_all_link.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "ذخیره تنظیمات ناموفق بود");
      }

      setProductSections((previous) => ({
        ...previous,
        [sectionKey]: {
          ...data.section,
          product_limit: Number(data.section.product_limit),
        },
      }));

      setSuccess("تنظیمات این بخش با موفقیت ذخیره شد.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // ذخیره تنظیمات اصلی بخش چرا پشن
  async function saveBenefitSettings() {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (!benefitSettings.title.trim()) {
        throw new Error("عنوان بخش نمی‌تواند خالی باشد.");
      }

      const response = await fetch(
        `${API}/admin/homepage/benefits/settings`,
        {
          method: "PUT",
          headers,
          body: JSON.stringify({
            ...benefitSettings,
            title: benefitSettings.title.trim(),
            eyebrow: benefitSettings.eyebrow.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "ذخیره تنظیمات ناموفق بود");
      }

      setBenefitSettings(data.settings);
      setSuccess("تنظیمات بخش چرا پشن ذخیره شد.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // باز کردن فرم افزودن مزیت
  function openNewBenefitForm() {
    setBenefitForm({
      ...emptyBenefitForm,
      sort_order: benefits.length + 1,
    });

    setEditingBenefitId(null);
    setShowBenefitForm(true);
    setError("");
    setSuccess("");
  }

  // باز کردن فرم ویرایش مزیت
  function editBenefit(benefit) {
    setBenefitForm({
      title: benefit.title || "",
      description: benefit.description || "",
      icon: benefit.icon || "truck",
      sort_order: Number(benefit.sort_order) || 0,
      is_active: benefit.is_active,
    });

    setEditingBenefitId(benefit.id);
    setShowBenefitForm(true);
    setError("");
    setSuccess("");
  }

  // ذخیره مزیت جدید یا ویرایش‌شده
  async function saveBenefit(e) {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (!benefitForm.title.trim()) {
        throw new Error("عنوان مزیت الزامی است.");
      }

      const response = await fetch(
        editingBenefitId
          ? `${API}/admin/homepage/benefits/${editingBenefitId}`
          : `${API}/admin/homepage/benefits`,
        {
          method: editingBenefitId ? "PUT" : "POST",
          headers,
          body: JSON.stringify({
            ...benefitForm,
            title: benefitForm.title.trim(),
            description: benefitForm.description.trim(),
            sort_order: Number(benefitForm.sort_order),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "ذخیره مزیت ناموفق بود");
      }

      const wasEditing = Boolean(editingBenefitId);

      setShowBenefitForm(false);
      setEditingBenefitId(null);
      setBenefitForm(emptyBenefitForm);

      await loadBenefits();

      setSuccess(
        wasEditing
          ? "مزیت با موفقیت ویرایش شد."
          : "مزیت جدید با موفقیت اضافه شد."
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // حذف مزیت
  async function deleteBenefit(benefit) {
    if (!window.confirm(`مزیت «${benefit.title}» حذف شود؟`)) {
      return;
    }

    try {
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API}/admin/homepage/benefits/${benefit.id}`,
        {
          method: "DELETE",
          headers,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "حذف مزیت ناموفق بود");
      }

      await loadBenefits();

      setSuccess("مزیت با موفقیت حذف شد.");
    } catch (err) {
      setError(err.message);
    }
  }

  // تغییر فیلدهای تنظیمات اینستاگرام
  function updateInstagramSetting(name, value) {
    setInstagramSettings((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  }

  // ذخیره تنظیمات اینستاگرام
  async function saveInstagramSettings() {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (!instagramSettings.title.trim()) {
        throw new Error("عنوان اینستاگرام نمی‌تواند خالی باشد.");
      }

      if (!instagramSettings.description.trim()) {
        throw new Error("توضیحات اینستاگرام نمی‌تواند خالی باشد.");
      }

      if (!instagramSettings.button_label.trim()) {
        throw new Error("متن دکمه اینستاگرام نمی‌تواند خالی باشد.");
      }

      if (!instagramSettings.link_url.trim()) {
        throw new Error("آدرس اینستاگرام الزامی است.");
      }

      let parsedUrl;

      try {
        parsedUrl = new URL(instagramSettings.link_url.trim());
      } catch {
        throw new Error("آدرس اینستاگرام معتبر نیست.");
      }

      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        throw new Error("آدرس باید با http یا https شروع شود.");
      }

      const response = await fetch(
        `${API}/admin/homepage/instagram/settings`,
        {
          method: "PUT",
          headers,
          body: JSON.stringify({
            is_active: instagramSettings.is_active,
            title: instagramSettings.title.trim(),
            description: instagramSettings.description.trim(),
            button_label: instagramSettings.button_label.trim(),
            link_url: instagramSettings.link_url.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "ذخیره تنظیمات اینستاگرام ناموفق بود"
        );
      }

      if (data.settings) {
        setInstagramSettings({
          ...defaultInstagramSettings,
          ...data.settings,
        });
      }

      setSuccess("تنظیمات اینستاگرام با موفقیت ذخیره شد.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // تغییر فیلدهای فوتر
  function updateFooterSetting(name, value) {
    setFooterSettings((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  }

  // تغییر لینک‌های فوتر
  function updateFooterLink(type, index, field, value) {
    setFooterSettings((previous) => ({
      ...previous,
      [type]: previous[type].map((link, i) =>
        i === index ? { ...link, [field]: value } : link
      ),
    }));

    setError("");
    setSuccess("");
  }

  // افزودن لینک جدید
  function addFooterLink(type) {
    setFooterSettings((previous) => ({
      ...previous,
      [type]: [
        ...previous[type],
        { label: "", url: "" },
      ],
    }));

    setError("");
    setSuccess("");
  }

  // حذف لینک
  
async function removeFooterLink(type, index) {
  if (saving) return;

  const nextSettings = {
    ...footerSettings,
    [type]: footerSettings[type].filter((_, i) => i !== index),
  };

  try {
    setSaving(true);
    setError("");
    setSuccess("");

    const response = await fetch(
      `${API}/admin/homepage/footer/settings`,
      {
        method: "PUT",
        headers,
        body: JSON.stringify({
          ...nextSettings,
          quick_links: nextSettings.quick_links.map((link) => ({
            label: link.label.trim(),
            url: link.url.trim(),
          })),
          support_links: nextSettings.support_links.map((link) => ({
            label: link.label.trim(),
            url: link.url.trim(),
          })),
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "حذف لینک ذخیره نشد.");
    }

    if (!data.settings) {
      throw new Error("پاسخ سرور معتبر نیست.");
    }

    setFooterSettings({
      ...defaultFooterSettings,
      ...data.settings,
      quick_links: Array.isArray(data.settings.quick_links)
        ? data.settings.quick_links
        : [],
      support_links: Array.isArray(data.settings.support_links)
        ? data.settings.support_links
        : [],
    });

    setSuccess("لینک با موفقیت حذف شد.");
  } catch (err) {
    setError(err.message);

    // دریافت مجدد اطلاعات واقعی از سرور
    try {
      await loadFooterSettings();
    } catch (reloadError) {
      setError(reloadError.message);
    }
  } finally {
    setSaving(false);
  }
}

  // ذخیره تنظیمات فوتر
  async function saveFooterSettings() {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const requiredFields = [
        ["brand_name", "نام برند"],
        ["brand_description", "توضیحات برند"],
        ["quick_links_title", "عنوان دسترسی سریع"],
        ["support_title", "عنوان پشتیبانی"],
        ["instagram_text", "متن اینستاگرام"],
        ["instagram_username", "آیدی اینستاگرام"],
        ["instagram_url", "آدرس اینستاگرام"],
      ];

      for (const [field, label] of requiredFields) {
        if (!String(footerSettings[field] || "").trim()) {
          throw new Error(`${label} نمی‌تواند خالی باشد.`);
        }
      }

      for (const type of ["quick_links", "support_links"]) {
        if (
          !Array.isArray(footerSettings[type]) ||
          footerSettings[type].some(
            (link) =>
              !String(link.label || "").trim() ||
              !String(link.url || "").trim()
          )
        ) {
          throw new Error("عنوان و آدرس تمام لینک‌ها باید تکمیل شوند.");
        }
      }

      let instagramUrl;

      try {
        instagramUrl = new URL(footerSettings.instagram_url.trim());
      } catch {
        throw new Error("آدرس اینستاگرام معتبر نیست.");
      }

      if (!["http:", "https:"].includes(instagramUrl.protocol)) {
        throw new Error("آدرس اینستاگرام معتبر نیست.");
      }

      const response = await fetch(
        `${API}/admin/homepage/footer/settings`,
        {
          method: "PUT",
          headers,
          body: JSON.stringify({
            ...footerSettings,
            brand_name: footerSettings.brand_name.trim(),
            brand_description: footerSettings.brand_description.trim(),
            quick_links_title: footerSettings.quick_links_title.trim(),
            quick_links: footerSettings.quick_links.map((link) => ({
              label: link.label.trim(),
              url: link.url.trim(),
            })),
            support_title: footerSettings.support_title.trim(),
            support_links: footerSettings.support_links.map((link) => ({
              label: link.label.trim(),
              url: link.url.trim(),
            })),
            instagram_text: footerSettings.instagram_text.trim(),
            instagram_username: footerSettings.instagram_username.trim(),
            instagram_url: footerSettings.instagram_url.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "ذخیره تنظیمات فوتر ناموفق بود");
      }

      if (data.settings) {
        setFooterSettings({
          ...defaultFooterSettings,
          ...data.settings,
          quick_links: Array.isArray(data.settings.quick_links)
            ? data.settings.quick_links
            : defaultFooterSettings.quick_links,
          support_links: Array.isArray(data.settings.support_links)
            ? data.settings.support_links
            : defaultFooterSettings.support_links,
        });
      }

      setSuccess("تنظیمات فوتر با موفقیت ذخیره شد.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // تغییر تنظیمات ظاهر سایت
function updateAppearanceSetting(name, value) {
  setAppearanceSettings((previous) => ({
    ...previous,
    [name]: value,
  }));

  setError("");
  setSuccess("");
}

// ذخیره تنظیمات ظاهر سایت
async function saveAppearanceSettings() {
  try {
    setSaving(true);
    setError("");
    setSuccess("");

    const response = await fetch(`${API}/admin/appearance`, {
      method: "PUT",
      headers,
      body: JSON.stringify(appearanceSettings),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "ذخیره تنظیمات ظاهر ناموفق بود");
    }

    if (data.settings) {
      setAppearanceSettings({
        ...defaultAppearanceSettings,
        ...data.settings,
      });
    }

    setSuccess("تنظیمات ظاهر سایت با موفقیت ذخیره شد.");
  } catch (err) {
    setError(err.message);
  } finally {
    setSaving(false);
  }
}

  return (
    <div dir="rtl" className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#493b3d]">
          مدیریت محتوای سایت
        </h2>

        <p className="mt-2 text-sm leading-7 text-[#81716e]">
          از این قسمت می‌توانید بخش‌های مختلف سایت پُشن را مدیریت کنید.
        </p>
      </div>

      {!selectedSection ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {contentSections.map((section) => (
            <button
              key={section.id}
              type="button"
              onClick={() => setActiveSection(section.id)}
              className="rounded-[20px] border border-[#eee7e4] bg-white p-5 text-right shadow-sm transition hover:-translate-y-1 hover:border-[#d7a0a9]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f8edef] text-2xl text-[#b97585]">
                  {section.icon}
                </div>

                <div>
                  <h3 className="font-bold text-[#493b3d]">
                    {section.title}
                  </h3>

                  <p className="mt-2 text-xs leading-6 text-[#81716e]">
                    {section.description}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#f1eae7] pt-4 text-xs font-semibold text-[#b97585]">
                <span>مدیریت این بخش</span>
                <span>←</span>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <section className="rounded-[22px] border border-[#eee7e4] bg-white p-6 shadow-sm">
          <button
            type="button"
            onClick={() => {
              setActiveSection(null);
              setError("");
              setSuccess("");
              resetForm();
              setShowBenefitForm(false);
              setEditingBenefitId(null);
            }}
            className="mb-6 text-sm font-semibold text-[#b97585]"
          >
            ← بازگشت به مدیریت محتوای سایت
          </button>

          <h3 className="text-lg font-bold text-[#493b3d]">
            {selectedSection.title}
          </h3>

          <p className="mt-3 text-sm leading-7 text-[#81716e]">
            {selectedSection.description}
          </p>

          {activeSection === "header" ? (
            <AdminHeaderSettings headers={headers} />
          ) : activeSection === "categories" ? (
            <div className="mt-6 space-y-6">
              {error && (
                <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
                  {error}
                </div>
              )}

              {success && (
                <div className="rounded-xl bg-green-50 p-4 text-sm text-green-700">
                  {success}
                </div>
              )}

              {/* تنظیمات نمایش دسته‌بندی‌ها */}
              <div className="space-y-5 rounded-2xl bg-[#faf6f5] p-5">
                <h4 className="font-bold text-[#704355]">
                  تنظیمات نمایش دایره‌ها
                </h4>

                <div>
                  <label className="mb-3 block text-sm font-semibold text-[#704355]">
                    اندازه دایره‌ها
                  </label>

                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { value: "small", label: "کوچک" },
                      { value: "medium", label: "متوسط" },
                      { value: "large", label: "بزرگ" },
                    ].map((item) => (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() =>
                          updateSetting("circle_size", item.value)
                        }
                        className={`rounded-xl border p-3 text-sm font-bold ${
                          settings.circle_size === item.value
                            ? "border-[#b97585] bg-[#f8edef] text-[#a65d7a]"
                            : "border-[#eee7e4] bg-white text-gray-600"
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-3 block text-sm font-semibold text-[#704355]">
                    فاصله بین دایره‌ها
                  </label>

                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { value: "small", label: "کم" },
                      { value: "medium", label: "متوسط" },
                      { value: "large", label: "زیاد" },
                    ].map((item) => (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() =>
                          updateSetting("circle_gap", item.value)
                        }
                        className={`rounded-xl border p-3 text-sm font-bold ${
                          settings.circle_gap === item.value
                            ? "border-[#b97585] bg-[#f8edef] text-[#a65d7a]"
                            : "border-[#eee7e4] bg-white text-gray-600"
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={saveSettings}
                  disabled={saving || loading}
                  className="rounded-xl bg-[#b97585] px-6 py-3 font-bold text-white disabled:opacity-50"
                >
                  {saving ? "در حال ذخیره..." : "ذخیره تنظیمات نمایش"}
                </button>
              </div>

              {/* مدیریت دسته‌بندی‌ها */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="font-bold text-[#704355]">
                    مدیریت دسته‌بندی‌ها
                  </h4>

                  <p className="mt-1 text-xs text-gray-500">
                    نام، تصویر و لینک دسته‌بندی‌ها را ویرایش کن.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setShowForm(true);
                    setError("");
                    setSuccess("");
                  }}
                  className="flex items-center gap-2 rounded-xl bg-[#b97585] px-5 py-3 text-sm font-bold text-white"
                >
                  <FiPlus />
                  افزودن دسته‌بندی
                </button>
              </div>

              {/* فرم افزودن و ویرایش */}
              {showForm && (
                <form
                  onSubmit={saveCategory}
                  className="space-y-5 rounded-2xl border border-[#f0dce3] p-5"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-[#704355]">
                      {editingId ? "ویرایش دسته‌بندی" : "دسته‌بندی جدید"}
                    </h4>

                    <button type="button" onClick={resetForm}>
                      <FiX size={20} />
                    </button>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-bold">
                        نام دسته‌بندی
                      </label>

                      <input
                        required
                        value={form.name}
                        onChange={(e) =>
                          setForm({ ...form, name: e.target.value })
                        }
                        placeholder="مثلاً لباس خواب"
                        className="w-full rounded-xl border p-3 outline-none focus:border-[#b97585]"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-bold">
                        شناسه انگلیسی و لینک
                      </label>

                      <input
                        required
                        dir="ltr"
                        value={form.slug}
                        onChange={(e) =>
                          setForm({ ...form, slug: e.target.value })
                        }
                        placeholder="sleepwear"
                        className="w-full rounded-xl border p-3 text-left outline-none focus:border-[#b97585]"
                      />

                      <p className="mt-2 text-xs text-gray-500" dir="ltr">
                        /products?category={form.slug || "slug"}
                      </p>
                    </div>

                    <div className="md:col-span-2">
                      <label className="mb-2 flex items-center gap-2 text-sm font-bold">
                        <FiImage />
                        انتخاب تصویر دسته‌بندی از سیستم
                      </label>

                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];

                          if (!file) return;

                          if (!file.type.startsWith("image/")) {
                            setError("لطفاً فقط فایل تصویری انتخاب کن.");
                            e.target.value = "";
                            return;
                          }

                          if (file.size > 5 * 1024 * 1024) {
                            setError("حجم تصویر نباید بیشتر از ۵ مگابایت باشد.");
                            e.target.value = "";
                            return;
                          }

                          setError("");
                          setSelectedImage(file);
                          setImagePreview(URL.createObjectURL(file));
                        }}
                        className="w-full rounded-xl border p-3"
                      />

                      <p className="mt-2 text-xs text-gray-500">
                        فرمت تصویر مجاز و حداکثر حجم فایل ۵ مگابایت است.
                        {editingId &&
                          " اگر تصویر جدید انتخاب نکنی، تصویر قبلی حفظ می‌شود."}
                      </p>
                    </div>

                    <div className="md:col-span-2">
                      <label className="mb-2 block text-sm font-bold">
                        توضیحات
                      </label>

                      <input
                        value={form.description}
                        onChange={(e) =>
                          setForm({ ...form, description: e.target.value })
                        }
                        placeholder="توضیحات دسته‌بندی"
                        className="w-full rounded-xl border p-3 outline-none focus:border-[#b97585]"
                      />
                    </div>
                  </div>

                  {imagePreview && (
                    <div className="flex items-center gap-3">
                      <img
                        src={imagePreview}
                        alt="پیش‌نمایش دسته‌بندی"
                        className="h-20 w-20 rounded-full border object-cover"
                      />

                      <span className="text-xs text-gray-500">
                        {selectedImage
                          ? "پیش‌نمایش تصویر جدید"
                          : "تصویر فعلی دسته‌بندی"}
                      </span>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded-xl bg-[#b97585] px-7 py-3 font-bold text-white disabled:opacity-50"
                    >
                      {saving ? "در حال ذخیره..." : "ذخیره دسته‌بندی"}
                    </button>

                    <button
                      type="button"
                      onClick={resetForm}
                      className="rounded-xl border px-6 py-3 font-bold text-gray-600"
                    >
                      انصراف
                    </button>
                  </div>
                </form>
              )}

              {/* فهرست دسته‌بندی‌ها */}
              {loading ? (
                <p className="py-8 text-center text-gray-500">
                  در حال دریافت اطلاعات...
                </p>
              ) : categories.length === 0 ? (
                <p className="rounded-xl bg-[#faf6f5] p-6 text-center text-sm text-gray-500">
                  هنوز دسته‌بندی‌ای ثبت نشده است.
                </p>
              ) : (
                <div className="space-y-3">
                  {categories.map((category) => (
                    <div
                      key={category.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#f0e5e9] p-4"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {category.image_url ? (
                          <img
                            src={
                              category.image_url.startsWith("http")
                                ? category.image_url
                                : `${API.replace("/api", "")}${category.image_url}`
                            }
                            alt={category.name}
                            className="h-14 w-14 shrink-0 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#f8edef] text-[#b97585]">
                            <FiTag size={22} />
                          </div>
                        )}

                        <div className="min-w-0">
                          <p className="font-bold text-[#493b3d]">
                            {category.name}
                          </p>

                          <p
                            dir="ltr"
                            className="mt-1 text-right text-xs text-gray-500"
                          >
                            {category.slug}
                          </p>

                          <span
                            className={`mt-1 inline-block text-xs ${
                              category.is_active
                                ? "text-green-600"
                                : "text-gray-400"
                            }`}
                          >
                            {category.is_active ? "فعال در سایت" : "غیرفعال"}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => editCategory(category)}
                          className="flex items-center gap-1 rounded-lg bg-[#fff0f5] px-3 py-2 text-xs font-bold text-[#a65d7a]"
                        >
                          <FiEdit2 />
                          ویرایش
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleCategory(category)}
                          className="flex items-center gap-1 rounded-lg bg-gray-100 px-3 py-2 text-xs font-bold text-gray-600"
                        >
                          <FiPower />
                          {category.is_active ? "غیرفعال" : "فعال"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : activeSection === "products" ? (
            <div className="mt-6 space-y-6">
              {error && (
                <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
                  {error}
                </div>
              )}

              {success && (
                <div className="rounded-xl bg-green-50 p-4 text-sm text-green-700">
                  {success}
                </div>
              )}

              {loading ? (
                <p className="py-8 text-center text-gray-500">
                  در حال دریافت تنظیمات...
                </p>
              ) : (
                <div className="grid gap-6 lg:grid-cols-2">
                  {[
                    {
                      key: "latest",
                      label: "جدیدترین محصولات",
                      description: "تنظیمات بخش جدیدترین محصولات صفحه اصلی",
                    },
                    {
                      key: "bestsellers",
                      label: "پرفروش‌ترین‌ها",
                      description: "تنظیمات بخش پرفروش‌ترین محصولات صفحه اصلی",
                    },
                  ].map((item) => {
                    const section = productSections[item.key];

                    return (
                      <div
                        key={item.key}
                        className="space-y-5 rounded-2xl border border-[#f0dce3] bg-[#faf6f5] p-5"
                      >
                        <div>
                          <h4 className="font-bold text-[#704355]">
                            {item.label}
                          </h4>

                          <p className="mt-2 text-xs text-gray-500">
                            {item.description}
                          </p>
                        </div>

                        <label className="flex items-center justify-between rounded-xl bg-white p-4">
                          <span className="text-sm font-semibold text-[#704355]">
                            نمایش این بخش در صفحه اصلی
                          </span>

                          <input
                            type="checkbox"
                            checked={section.is_active}
                            onChange={(e) =>
                              updateProductSection(
                                item.key,
                                "is_active",
                                e.target.checked
                              )
                            }
                            className="h-5 w-5 accent-[#b97585]"
                          />
                        </label>

                        <div>
                          <label className="mb-2 block text-sm font-semibold text-[#704355]">
                            عنوان بخش
                          </label>

                          <input
                            type="text"
                            value={section.title}
                            onChange={(e) =>
                              updateProductSection(
                                item.key,
                                "title",
                                e.target.value
                              )
                            }
                            maxLength={150}
                            className="w-full rounded-xl border border-[#eee7e4] bg-white p-3 outline-none focus:border-[#b97585]"
                          />
                        </div>

                        <div>
                          <label className="mb-2 block text-sm font-semibold text-[#704355]">
                            تعداد محصولات قابل نمایش
                          </label>

                          <input
                            type="number"
                            min="1"
                            max="50"
                            value={section.product_limit}
                            onChange={(e) =>
                              updateProductSection(
                                item.key,
                                "product_limit",
                                e.target.value
                              )
                            }
                            className="w-full rounded-xl border border-[#eee7e4] bg-white p-3 outline-none focus:border-[#b97585]"
                          />

                          <p className="mt-2 text-xs text-gray-500">
                            عددی بین ۱ تا ۵۰ وارد کن.
                          </p>
                        </div>

                        <div>
                          <label className="mb-2 block text-sm font-semibold text-[#704355]">
                            لینک مشاهده همه
                          </label>

                          <input
                            type="text"
                            dir="ltr"
                            value={section.view_all_link}
                            onChange={(e) =>
                              updateProductSection(
                                item.key,
                                "view_all_link",
                                e.target.value
                              )
                            }
                            placeholder="/products"
                            className="w-full rounded-xl border border-[#eee7e4] bg-white p-3 text-left outline-none focus:border-[#b97585]"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => saveProductSection(item.key)}
                          disabled={saving}
                          className="w-full rounded-xl bg-[#b97585] px-6 py-3 font-bold text-white disabled:opacity-50"
                        >
                          {saving
                            ? "در حال ذخیره..."
                            : `ذخیره تنظیمات ${item.label}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : activeSection === "benefits" ? (
            <div className="mt-6 space-y-6">
              {error && (
                <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
                  {error}
                </div>
              )}

              {success && (
                <div className="rounded-xl bg-green-50 p-4 text-sm text-green-700">
                  {success}
                </div>
              )}

              {loading ? (
                <p className="py-8 text-center text-gray-500">
                  در حال دریافت اطلاعات...
                </p>
              ) : (
                <>
                  {/* تنظیمات اصلی بخش */}
                  <div className="space-y-5 rounded-2xl bg-[#faf6f5] p-5">
                    <h4 className="font-bold text-[#704355]">
                      تنظیمات اصلی بخش چرا پشن؟
                    </h4>

                    <label className="flex items-center justify-between rounded-xl bg-white p-4">
                      <span className="text-sm font-semibold text-[#704355]">
                        نمایش بخش در صفحه اصلی
                      </span>

                      <input
                        type="checkbox"
                        checked={benefitSettings.is_active}
                        onChange={(e) =>
                          setBenefitSettings((previous) => ({
                            ...previous,
                            is_active: e.target.checked,
                          }))
                        }
                        className="h-5 w-5 accent-[#b97585]"
                      />
                    </label>

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-[#704355]">
                        متن کوچک بالای عنوان
                      </label>

                      <input
                        type="text"
                        value={benefitSettings.eyebrow}
                        onChange={(e) =>
                          setBenefitSettings((previous) => ({
                            ...previous,
                            eyebrow: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-[#eee7e4] bg-white p-3 outline-none focus:border-[#b97585]"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-[#704355]">
                        عنوان اصلی
                      </label>

                      <input
                        type="text"
                        value={benefitSettings.title}
                        onChange={(e) =>
                          setBenefitSettings((previous) => ({
                            ...previous,
                            title: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-[#eee7e4] bg-white p-3 outline-none focus:border-[#b97585]"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={saveBenefitSettings}
                      disabled={saving}
                      className="rounded-xl bg-[#b97585] px-6 py-3 font-bold text-white disabled:opacity-50"
                    >
                      {saving ? "در حال ذخیره..." : "ذخیره تنظیمات اصلی"}
                    </button>
                  </div>

                  {/* مدیریت مزیت‌ها */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="font-bold text-[#704355]">
                        مدیریت مزیت‌ها
                      </h4>

                      <p className="mt-2 text-xs text-gray-500">
                        عنوان، توضیحات، آیکون و ترتیب نمایش هر مزیت را مدیریت کن.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={openNewBenefitForm}
                      className="flex items-center gap-2 rounded-xl bg-[#b97585] px-5 py-3 text-sm font-bold text-white"
                    >
                      <FiPlus />
                      افزودن مزیت
                    </button>
                  </div>

                  {/* فرم افزودن و ویرایش */}
                  {showBenefitForm && (
                    <form
                      onSubmit={saveBenefit}
                      className="space-y-5 rounded-2xl border border-[#f0dce3] p-5"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-[#704355]">
                          {editingBenefitId
                            ? "ویرایش مزیت"
                            : "افزودن مزیت جدید"}
                        </h4>

                        <button
                          type="button"
                          onClick={() => {
                            setShowBenefitForm(false);
                            setEditingBenefitId(null);
                            setBenefitForm(emptyBenefitForm);
                          }}
                        >
                          <FiX size={20} />
                        </button>
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-bold">
                          عنوان مزیت
                        </label>

                        <input
                          required
                          value={benefitForm.title}
                          onChange={(e) =>
                            setBenefitForm((previous) => ({
                              ...previous,
                              title: e.target.value,
                            }))
                          }
                          placeholder="مثلاً ارسال سریع"
                          className="w-full rounded-xl border p-3 outline-none focus:border-[#b97585]"
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-bold">
                          توضیحات
                        </label>

                        <input
                          value={benefitForm.description}
                          onChange={(e) =>
                            setBenefitForm((previous) => ({
                              ...previous,
                              description: e.target.value,
                            }))
                          }
                          placeholder="مثلاً ارسال به سراسر کشور"
                          className="w-full rounded-xl border p-3 outline-none focus:border-[#b97585]"
                        />
                      </div>

                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <label className="mb-2 block text-sm font-bold">
                            آیکون
                          </label>

                          <select
                            value={benefitForm.icon}
                            onChange={(e) =>
                              setBenefitForm((previous) => ({
                                ...previous,
                                icon: e.target.value,
                              }))
                            }
                            className="w-full rounded-xl border bg-white p-3 outline-none focus:border-[#b97585]"
                          >
                            <option value="truck">ارسال سریع</option>
                            <option value="package">بسته‌بندی</option>
                            <option value="shield">کیفیت و اطمینان</option>
                            <option value="credit-card">پرداخت امن</option>
                          </select>
                        </div>

                        <div>
                          <label className="mb-2 block text-sm font-bold">
                            ترتیب نمایش
                          </label>

                          <input
                            type="number"
                            min="0"
                            value={benefitForm.sort_order}
                            onChange={(e) =>
                              setBenefitForm((previous) => ({
                                ...previous,
                                sort_order: e.target.value,
                              }))
                            }
                            className="w-full rounded-xl border p-3 outline-none focus:border-[#b97585]"
                          />
                        </div>
                      </div>

                      <label className="flex items-center justify-between rounded-xl bg-[#faf6f5] p-4">
                        <span className="text-sm font-semibold">
                          نمایش این مزیت در سایت
                        </span>

                        <input
                          type="checkbox"
                          checked={benefitForm.is_active}
                          onChange={(e) =>
                            setBenefitForm((previous) => ({
                              ...previous,
                              is_active: e.target.checked,
                            }))
                          }
                          className="h-5 w-5 accent-[#b97585]"
                        />
                      </label>

                      <div className="flex flex-wrap gap-3">
                        <button
                          type="submit"
                          disabled={saving}
                          className="rounded-xl bg-[#b97585] px-7 py-3 font-bold text-white disabled:opacity-50"
                        >
                          {saving ? "در حال ذخیره..." : "ذخیره مزیت"}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setShowBenefitForm(false);
                            setEditingBenefitId(null);
                            setBenefitForm(emptyBenefitForm);
                          }}
                          className="rounded-xl border px-6 py-3 font-bold text-gray-600"
                        >
                          انصراف
                        </button>
                      </div>
                    </form>
                  )}

                  {/* فهرست مزیت‌ها */}
                  {benefits.length === 0 ? (
                    <p className="rounded-xl bg-[#faf6f5] p-6 text-center text-sm text-gray-500">
                      هنوز مزیتی ثبت نشده است.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {benefits.map((benefit) => (
                        <div
                          key={benefit.id}
                          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#f0e5e9] p-4"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-[#493b3d]">
                              {benefit.title}
                            </p>

                            <p className="mt-1 text-sm text-gray-500">
                              {benefit.description}
                            </p>

                            <div className="mt-2 flex flex-wrap gap-3 text-xs text-gray-500">
                              <span>آیکون: {benefit.icon}</span>

                              <span>ترتیب: {benefit.sort_order}</span>

                              <span
                                className={
                                  benefit.is_active
                                    ? "text-green-600"
                                    : "text-gray-400"
                                }
                              >
                                {benefit.is_active
                                  ? "فعال در سایت"
                                  : "غیرفعال"}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => editBenefit(benefit)}
                              className="flex items-center gap-1 rounded-lg bg-[#fff0f5] px-3 py-2 text-xs font-bold text-[#a65d7a]"
                            >
                              <FiEdit2 />
                              ویرایش
                            </button>

                            <button
                              type="button"
                              onClick={() => deleteBenefit(benefit)}
                              className="flex items-center gap-1 rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-600"
                            >
                              <FiX />
                              حذف
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          ) : activeSection === "instagram" ? (
            <div className="mt-6 space-y-6">
              {error && (
                <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
                  {error}
                </div>
              )}

              {success && (
                <div className="rounded-xl bg-green-50 p-4 text-sm text-green-700">
                  {success}
                </div>
              )}

              {loading ? (
                <p className="py-8 text-center text-gray-500">
                  در حال دریافت تنظیمات اینستاگرام...
                </p>
              ) : (
                <div className="space-y-5 rounded-2xl bg-[#faf6f5] p-5">
                  <h4 className="font-bold text-[#704355]">
                    تنظیمات بخش اینستاگرام
                  </h4>

                  <label className="flex items-center justify-between rounded-xl bg-white p-4">
                    <span className="text-sm font-semibold text-[#704355]">
                      نمایش بخش اینستاگرام در صفحه اصلی
                    </span>

                    <input
                      type="checkbox"
                      checked={Boolean(instagramSettings.is_active)}
                      onChange={(e) =>
                        updateInstagramSetting("is_active", e.target.checked)
                      }
                      className="h-5 w-5 accent-[#b97585]"
                    />
                  </label>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#704355]">
                      عنوان اصلی
                    </label>

                    <input
                      type="text"
                      value={instagramSettings.title}
                      onChange={(e) =>
                        updateInstagramSetting("title", e.target.value)
                      }
                      maxLength={255}
                      placeholder="ما رو در اینستاگرام دنبال کنید"
                      className="w-full rounded-xl border border-[#eee7e4] bg-white p-3 outline-none focus:border-[#b97585]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#704355]">
                      توضیحات
                    </label>

                    <textarea
                      rows={3}
                      value={instagramSettings.description}
                      onChange={(e) =>
                        updateInstagramSetting("description", e.target.value)
                      }
                      placeholder="توضیحات بخش اینستاگرام"
                      className="w-full resize-y rounded-xl border border-[#eee7e4] bg-white p-3 outline-none focus:border-[#b97585]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#704355]">
                      متن دکمه
                    </label>

                    <input
                      type="text"
                      dir="ltr"
                      value={instagramSettings.button_label}
                      onChange={(e) =>
                        updateInstagramSetting("button_label", e.target.value)
                      }
                      maxLength={255}
                      placeholder="@poshen.store"
                      className="w-full rounded-xl border border-[#eee7e4] bg-white p-3 text-left outline-none focus:border-[#b97585]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#704355]">
                      آدرس صفحه اینستاگرام
                    </label>

                    <input
                      type="url"
                      dir="ltr"
                      value={instagramSettings.link_url}
                      onChange={(e) =>
                        updateInstagramSetting("link_url", e.target.value)
                      }
                      placeholder="https://instagram.com/poshen.store"
                      className="w-full rounded-xl border border-[#eee7e4] bg-white p-3 text-left outline-none focus:border-[#b97585]"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={saveInstagramSettings}
                    disabled={saving || loading}
                    className="rounded-xl bg-[#b97585] px-7 py-3 font-bold text-white transition hover:bg-[#a96878] disabled:opacity-50"
                  >
                    {saving ? "در حال ذخیره..." : "ذخیره تنظیمات اینستاگرام"}
                  </button>
                </div>
              )}
            </div>
          ) : activeSection === "footer" ? (
            <div className="mt-6 space-y-6">
              {error && (
                <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
                  {error}
                </div>
              )}

              {success && (
                <div className="rounded-xl bg-green-50 p-4 text-sm text-green-700">
                  {success}
                </div>
              )}

              {loading ? (
                <p className="py-8 text-center text-gray-500">
                  در حال دریافت تنظیمات فوتر...
                </p>
              ) : (
                <div className="space-y-6">
                  {/* اطلاعات برند */}
                  <div className="space-y-4 rounded-2xl bg-[#faf6f5] p-5">
                    <h4 className="font-bold text-[#704355]">
                      اطلاعات برند
                    </h4>

                    <div>
                      <label className="mb-2 block text-sm font-semibold">
                        نام برند
                      </label>

                      <input
                        value={footerSettings.brand_name}
                        onChange={(e) =>
                          updateFooterSetting("brand_name", e.target.value)
                        }
                        className="w-full rounded-xl border bg-white p-3 outline-none focus:border-[#b97585]"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold">
                        توضیحات برند
                      </label>

                      <textarea
                        rows={3}
                        value={footerSettings.brand_description}
                        onChange={(e) =>
                          updateFooterSetting(
                            "brand_description",
                            e.target.value
                          )
                        }
                        className="w-full rounded-xl border bg-white p-3 outline-none focus:border-[#b97585]"
                      />
                    </div>
                  </div>

                  {/* دسترسی سریع */}
                  <div className="space-y-4 rounded-2xl bg-[#faf6f5] p-5">
                    <h4 className="font-bold text-[#704355]">
                      لینک‌های دسترسی سریع
                    </h4>

                    <input
                      value={footerSettings.quick_links_title}
                      onChange={(e) =>
                        updateFooterSetting(
                          "quick_links_title",
                          e.target.value
                        )
                      }
                      placeholder="عنوان بخش"
                      className="w-full rounded-xl border bg-white p-3 outline-none focus:border-[#b97585]"
                    />

                    {footerSettings.quick_links.map((link, index) => (
                      <div
                        key={index}
                        className="grid gap-3 rounded-xl bg-white p-3 md:grid-cols-[1fr_1fr_auto]"
                      >
                        <input
                          value={link.label}
                          onChange={(e) =>
                            updateFooterLink(
                              "quick_links",
                              index,
                              "label",
                              e.target.value
                            )
                          }
                          placeholder="عنوان لینک"
                          className="rounded-lg border p-3 outline-none focus:border-[#b97585]"
                        />

                        <input
                          dir="ltr"
                          value={link.url}
                          onChange={(e) =>
                            updateFooterLink(
                              "quick_links",
                              index,
                              "url",
                              e.target.value
                            )
                          }
                          placeholder="/products"
                          className="rounded-lg border p-3 text-left outline-none focus:border-[#b97585]"
                        />

                        <button
                          type="button"
                          onClick={() =>
                            removeFooterLink("quick_links", index)
                          }
                          className="rounded-lg bg-red-50 px-4 py-2 text-red-600"
                        >
                          <FiX />
                        </button>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() => addFooterLink("quick_links")}
                      className="rounded-xl border border-[#b97585] px-4 py-3 text-sm font-bold text-[#b97585]"
                    >
                      + افزودن لینک
                    </button>
                  </div>

                  {/* پشتیبانی */}
                  <div className="space-y-4 rounded-2xl bg-[#faf6f5] p-5">
                    <h4 className="font-bold text-[#704355]">
                      لینک‌های پشتیبانی
                    </h4>

                    <input
                      value={footerSettings.support_title}
                      onChange={(e) =>
                        updateFooterSetting("support_title", e.target.value)
                      }
                      placeholder="عنوان بخش"
                      className="w-full rounded-xl border bg-white p-3 outline-none focus:border-[#b97585]"
                    />

                    {footerSettings.support_links.map((link, index) => (
                      <div
                        key={index}
                        className="grid gap-3 rounded-xl bg-white p-3 md:grid-cols-[1fr_1fr_auto]"
                      >
                        <input
                          value={link.label}
                          onChange={(e) =>
                            updateFooterLink(
                              "support_links",
                              index,
                              "label",
                              e.target.value
                            )
                          }
                          placeholder="عنوان لینک"
                          className="rounded-lg border p-3 outline-none focus:border-[#b97585]"
                        />

                        <input
                          dir="ltr"
                          value={link.url}
                          onChange={(e) =>
                            updateFooterLink(
                              "support_links",
                              index,
                              "url",
                              e.target.value
                            )
                          }
                          placeholder="/contact"
                          className="rounded-lg border p-3 text-left outline-none focus:border-[#b97585]"
                        />

                        <button
                          type="button"
                          onClick={() =>
                            removeFooterLink("support_links", index)
                          }
                          className="rounded-lg bg-red-50 px-4 py-2 text-red-600"
                        >
                          <FiX />
                        </button>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() => addFooterLink("support_links")}
                      className="rounded-xl border border-[#b97585] px-4 py-3 text-sm font-bold text-[#b97585]"
                    >
                      + افزودن لینک
                    </button>
                  </div>

                  {/* اینستاگرام فوتر */}
                  <div className="space-y-4 rounded-2xl bg-[#faf6f5] p-5">
                    <h4 className="font-bold text-[#704355]">
                      اینستاگرام فوتر
                    </h4>

                    <div>
                      <label className="mb-2 block text-sm font-semibold">
                        متن معرفی اینستاگرام
                      </label>

                      <input
                        value={footerSettings.instagram_text}
                        onChange={(e) =>
                          updateFooterSetting(
                            "instagram_text",
                            e.target.value
                          )
                        }
                        className="w-full rounded-xl border bg-white p-3 outline-none focus:border-[#b97585]"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold">
                        آیدی اینستاگرام
                      </label>

                      <input
                        dir="ltr"
                        value={footerSettings.instagram_username}
                        onChange={(e) =>
                          updateFooterSetting(
                            "instagram_username",
                            e.target.value
                          )
                        }
                        className="w-full rounded-xl border bg-white p-3 text-left outline-none focus:border-[#b97585]"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold">
                        لینک صفحه اینستاگرام
                      </label>

                      <input
                        dir="ltr"
                        value={footerSettings.instagram_url}
                        onChange={(e) =>
                          updateFooterSetting(
                            "instagram_url",
                            e.target.value
                          )
                        }
                        className="w-full rounded-xl border bg-white p-3 text-left outline-none focus:border-[#b97585]"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={saveFooterSettings}
                    disabled={saving || loading}
                    className="w-full rounded-xl bg-[#b97585] px-7 py-4 font-bold text-white transition hover:bg-[#a96878] disabled:opacity-50"
                  >
                    {saving
                      ? "در حال ذخیره..."
                      : "ذخیره تمام تنظیمات فوتر"}
                  </button>
                </div>
              )}
            </div>
                    ) : activeSection === "appearance" ? (
            <div className="mt-6 space-y-6">

              {error && (
                <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
                  {error}
                </div>
              )}

              {success && (
                <div className="rounded-xl bg-green-50 p-4 text-sm text-green-700">
                  {success}
                </div>
              )}

              {loading ? (
                <p className="py-8 text-center text-gray-500">
                  در حال دریافت تنظیمات ظاهر سایت...
                </p>
              ) : (
                <div className="space-y-6">

                  {/* رنگ‌های سایت */}
                  <div className="space-y-5 rounded-2xl bg-[#faf6f5] p-5">
                    <h4 className="font-bold text-[#704355]">
                      رنگ‌بندی کلی سایت
                    </h4>

                    {[
                      {
                        key: "primary_color",
                        label: "رنگ اصلی",
                      },
                      {
                        key: "secondary_color",
                        label: "رنگ مکمل",
                      },
                      {
                        key: "accent_color",
                        label: "رنگ تأکیدی",
                      },
                      {
                        key: "background_color",
                        label: "رنگ پس‌زمینه",
                      },
                      {
                        key: "text_color",
                        label: "رنگ نوشته‌ها",
                      },
                    ].map((item) => (
                      <div
                        key={item.key}
                        className="flex items-center justify-between gap-4 rounded-xl bg-white p-4"
                      >
                        <label className="text-sm font-semibold text-[#493b3d]">
                          {item.label}
                        </label>

                        <div className="flex items-center gap-3">
                          <span
                            dir="ltr"
                            className="text-xs text-gray-500"
                          >
                            {appearanceSettings[item.key]}
                          </span>

                          <input
                            type="color"
                            value={appearanceSettings[item.key]}
                            onChange={(e) =>
                              updateAppearanceSetting(
                                item.key,
                                e.target.value.toUpperCase()
                              )
                            }
                            className="h-10 w-12 cursor-pointer rounded-lg border-0 bg-transparent"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* فونت سایت */}
                  <div className="space-y-3 rounded-2xl bg-[#faf6f5] p-5">
                    <h4 className="font-bold text-[#704355]">
                      فونت سایت
                    </h4>

                    <select
                      value={appearanceSettings.font_family}
                      onChange={(e) =>
                        updateAppearanceSetting(
                          "font_family",
                          e.target.value
                        )
                      }
                      className="w-full rounded-xl border border-[#eee7e4] bg-white p-3 outline-none focus:border-[#b97585]"
                    >
                      <option value="Vazirmatn">وزیرمتن</option>
                      <option value="Tahoma">Tahoma</option>
                      <option value="Arial">Arial</option>
                    </select>
                  </div>

                  {/* گردی گوشه‌ها */}
                  <div className="space-y-3 rounded-2xl bg-[#faf6f5] p-5">
                    <h4 className="font-bold text-[#704355]">
                      گردی گوشه‌های عناصر
                    </h4>

                    <select
                      value={appearanceSettings.border_radius}
                      onChange={(e) =>
                        updateAppearanceSetting(
                          "border_radius",
                          e.target.value
                        )
                      }
                      className="w-full rounded-xl border border-[#eee7e4] bg-white p-3 outline-none focus:border-[#b97585]"
                    >
                      <option value="0">بدون گردی</option>
                      <option value="4px">کم</option>
                      <option value="8px">متوسط</option>
                      <option value="12px">زیاد</option>
                      <option value="16px">خیلی زیاد</option>
                      <option value="20px">گردی بیشتر</option>
                    </select>
                  </div>

                  {/* پیش‌نمایش */}
                  <div
                    className="space-y-3 border p-5"
                    style={{
                      backgroundColor: appearanceSettings.background_color,
                      borderRadius: appearanceSettings.border_radius,
                      borderColor: appearanceSettings.secondary_color,
                    }}
                  >
                    <h4
                      className="font-bold"
                      style={{ color: appearanceSettings.primary_color }}
                    >
                      پیش‌نمایش رنگ‌بندی پُشن
                    </h4>

                    <p
                      className="text-sm"
                      style={{ color: appearanceSettings.text_color }}
                    >
                      این یک پیش‌نمایش از رنگ‌ها و فونت انتخابی شماست.
                    </p>

                    <button
                      type="button"
                      style={{
                        backgroundColor: appearanceSettings.accent_color,
                        color: "#FFFFFF",
                        borderRadius: appearanceSettings.border_radius,
                      }}
                      className="px-6 py-3 font-bold"
                    >
                      نمونه دکمه
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={saveAppearanceSettings}
                    disabled={saving || loading}
                    className="w-full rounded-xl bg-[#b97585] px-7 py-4 font-bold text-white transition hover:bg-[#a96878] disabled:opacity-50"
                  >
                    {saving
                      ? "در حال ذخیره..."
                      : "ذخیره تنظیمات ظاهر سایت"}
                  </button>

                </div>
              )}
            </div>
          ) : (
            <div className="mt-6 rounded-xl bg-[#faf6f5] p-5">
              <p className="text-sm font-semibold text-[#9e6975]">
                این بخش انتخاب شده است.
              </p>

              <p className="mt-2 text-xs leading-7 text-[#81716e]">
                امکانات مدیریت این بخش را در مراحل بعد اضافه می‌کنیم.
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default AdminSiteContent;
