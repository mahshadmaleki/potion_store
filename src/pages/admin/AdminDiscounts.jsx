
import { useEffect, useState } from "react";

const API = "http://localhost:5000/api";

const emptyProduct = {
  product_id: "",
  discount_type: "percent",
  discount_value: "",
  campaign_id: "",
  starts_at: "",
  ends_at: "",
  is_active: true,
};

const emptyCoupon = {
  code: "",
  discount_type: "percent",
  discount_value: "",
  min_order_amount: 0,
  max_discount_amount: "",
  usage_limit: "",
  starts_at: "",
  ends_at: "",
  is_active: true,
};

const emptyCampaign = {
  title: "",
  description: "",
  starts_at: "",
  ends_at: "",
  banner_id: "",
  collection_id: "",
  banner_image: "",
  display_type: "none",
  is_active: true,
};

const inputClass =
  "w-full rounded-xl border border-[#eee3e1] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#bd7888]";

const buttonClass =
  "rounded-xl bg-[#b97585] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#a85f72] disabled:opacity-50";

function AdminDiscounts() {
  const [activeTab, setActiveTab] = useState("products");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [products, setProducts] = useState([]);
  const [collections, setCollections] = useState([]);
  const [banners, setBanners] = useState([]);

  const [productDiscounts, setProductDiscounts] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [coupons, setCoupons] = useState([]);

  const [shipping, setShipping] = useState({
    is_active: false,
    min_order_amount: 0,
    shipping_cost: 70000,
  });

  const [productForm, setProductForm] = useState(emptyProduct);
  const [couponForm, setCouponForm] = useState(emptyCoupon);
  const [campaignForm, setCampaignForm] = useState(emptyCampaign);
  const [campaignProducts, setCampaignProducts] = useState([]);

  const [editingCoupon, setEditingCoupon] = useState(null);
  const [editingCampaign, setEditingCampaign] = useState(null);

  const token = localStorage.getItem("adminToken");

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };

  const request = async (url, options = {}) => {
    const response = await fetch(`${API}${url}`, {
      ...options,
      headers: {
        ...headers,
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || data.success === false) {
      throw new Error(data.message || "خطا در ارتباط با سرور");
    }

    return data;
  };

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const [
        discountData,
        productData,
        collectionData,
        bannerData,
      ] = await Promise.all([
        request("/admin/discounts"),
        request("/products?limit=100"),
        request("/admin/collections"),
        request("/admin/homepage/banners"),
      ]);

      setProductDiscounts(discountData.productDiscounts || []);
      setCampaigns(discountData.campaigns || []);
      setCoupons(discountData.coupons || []);

      if (discountData.shipping) {
        setShipping(discountData.shipping);
      }

      setProducts(
        Array.isArray(productData)
          ? productData
          : productData.products || []
      );

      setCollections(
        Array.isArray(collectionData)
          ? collectionData
          : collectionData.collections || []
      );

      setBanners(
        Array.isArray(bannerData)
          ? bannerData
          : bannerData.banners || []
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const showSuccess = (message) => {
    setSuccess(message);
    setError("");
  };

  const handleError = (err) => {
    setError(err.message || "خطایی رخ داد");
    setSuccess("");
  };

  // تخفیف محصولات

  const saveProductDiscount = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      await request("/admin/discounts/products", {
        method: "POST",
        body: JSON.stringify({
          ...productForm,
          product_id: Number(productForm.product_id),
          discount_value: Number(productForm.discount_value),
          campaign_id: productForm.campaign_id
            ? Number(productForm.campaign_id)
            : null,
        }),
      });

      showSuccess("تخفیف محصول ذخیره شد");
      setProductForm(emptyProduct);
      await loadData();
    } catch (err) {
      handleError(err);
    } finally {
      setSaving(false);
    }
  };

  const deleteProductDiscount = async (id) => {
    if (!window.confirm("تخفیف این محصول حذف شود؟")) return;

    try {
      await request(`/admin/discounts/products/${id}`, {
        method: "DELETE",
      });

      showSuccess("تخفیف محصول حذف شد");
      await loadData();
    } catch (err) {
      handleError(err);
    }
  };

  // کدهای تخفیف

  const saveCoupon = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const body = {
        ...couponForm,
        discount_value: Number(couponForm.discount_value),
        min_order_amount: Number(couponForm.min_order_amount || 0),
        max_discount_amount: couponForm.max_discount_amount
          ? Number(couponForm.max_discount_amount)
          : null,
        usage_limit: couponForm.usage_limit
          ? Number(couponForm.usage_limit)
          : null,
      };

      if (editingCoupon) {
        await request(`/admin/discounts/coupons/${editingCoupon}`, {
          method: "PUT",
          body: JSON.stringify(body),
        });
      } else {
        await request("/admin/discounts/coupons", {
          method: "POST",
          body: JSON.stringify(body),
        });
      }

      showSuccess("کد تخفیف ذخیره شد");
      setCouponForm(emptyCoupon);
      setEditingCoupon(null);
      await loadData();
    } catch (err) {
      handleError(err);
    } finally {
      setSaving(false);
    }
  };

  const editCoupon = (coupon) => {
    setEditingCoupon(coupon.id);

    setCouponForm({
      code: coupon.code,
      discount_type: coupon.discount_type,
      discount_value: coupon.discount_value,
      min_order_amount: coupon.min_order_amount || 0,
      max_discount_amount: coupon.max_discount_amount || "",
      usage_limit: coupon.usage_limit || "",
      starts_at: coupon.starts_at
        ? coupon.starts_at.slice(0, 16)
        : "",
      ends_at: coupon.ends_at
        ? coupon.ends_at.slice(0, 16)
        : "",
      is_active: coupon.is_active,
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteCoupon = async (id) => {
    if (!window.confirm("این کد تخفیف حذف شود؟")) return;

    try {
      await request(`/admin/discounts/coupons/${id}`, {
        method: "DELETE",
      });

      showSuccess("کد تخفیف حذف شد");
      await loadData();
    } catch (err) {
      handleError(err);
    }
  };

  // محصولات جشنواره

  const addCampaignProduct = () => {
    setCampaignProducts((prev) => [
      ...prev,
      {
        product_id: "",
        discount_type: "percent",
        discount_value: "",
      },
    ]);
  };

  const updateCampaignProduct = (index, field, value) => {
    setCampaignProducts((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  };

  const removeCampaignProduct = (index) => {
    setCampaignProducts((prev) =>
      prev.filter((_, i) => i !== index)
    );
  };

  // آپلود تصویر اختصاصی جشنواره

  const uploadCampaignBanner = async (file) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("فقط فایل تصویری مجاز است");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("حجم تصویر نباید بیشتر از ۵ مگابایت باشد");
      return;
    }

    setUploadingBanner(true);
    setError("");
    setSuccess("");

    try {
      const formData = new FormData();
      formData.append("image", file);

      const response = await fetch(
        `${API}/admin/discounts/campaigns/upload-banner`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success || !data.image) {
        throw new Error(data.message || "آپلود تصویر ناموفق بود");
      }

      setCampaignForm((prev) => ({
        ...prev,
        banner_image: data.image,
      }));

      showSuccess("تصویر بنر با موفقیت آپلود شد");
    } catch (err) {
      handleError(err);
    } finally {
      setUploadingBanner(false);
    }
  };

  // ذخیره جشنواره

  const saveCampaign = async (e) => {
    e.preventDefault();

    if (uploadingBanner) {
      setError("لطفاً تا پایان آپلود تصویر صبر کن");
      return;
    }

    if (
      campaignForm.display_type === "banner" &&
      !campaignForm.banner_image
    ) {
      setError("برای نمایش جشنواره در بنرهای صفحه اصلی، تصویر انتخاب کن");
      return;
    }

    setSaving(true);

    try {
      const body = {
        ...campaignForm,
        banner_id: campaignForm.banner_id
          ? Number(campaignForm.banner_id)
          : null,
        collection_id: campaignForm.collection_id
          ? Number(campaignForm.collection_id)
          : null,
        banner_image: campaignForm.banner_image || null,
        display_type: campaignForm.display_type || "none",
        products: campaignProducts.map((item) => ({
          product_id: Number(item.product_id),
          discount_type: item.discount_type,
          discount_value: Number(item.discount_value),
        })),
      };

      if (editingCampaign) {
        await request(`/admin/discounts/campaigns/${editingCampaign}`, {
          method: "PUT",
          body: JSON.stringify(body),
        });
      } else {
        await request("/admin/discounts/campaigns", {
          method: "POST",
          body: JSON.stringify(body),
        });
      }

      showSuccess("جشنواره ذخیره شد");

      setCampaignForm(emptyCampaign);
      setCampaignProducts([]);
      setEditingCampaign(null);

      await loadData();
    } catch (err) {
      handleError(err);
    } finally {
      setSaving(false);
    }
  };

  const editCampaign = (campaign) => {
    setEditingCampaign(campaign.id);

    setCampaignForm({
      title: campaign.title || "",
      description: campaign.description || "",
      starts_at: campaign.starts_at
        ? campaign.starts_at.slice(0, 16)
        : "",
      ends_at: campaign.ends_at
        ? campaign.ends_at.slice(0, 16)
        : "",
      banner_id: campaign.banner_id || "",
      collection_id: campaign.collection_id || "",
      banner_image: campaign.banner_image || "",
      display_type: campaign.display_type || "none",
      is_active: campaign.is_active,
    });

    setCampaignProducts(
      (campaign.products || []).map((item) => ({
        product_id: String(item.product_id),
        discount_type: item.discount_type,
        discount_value: String(item.discount_value),
      }))
    );

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteCampaign = async (id) => {
    if (!window.confirm("این جشنواره حذف شود؟")) return;

    try {
      await request(`/admin/discounts/campaigns/${id}`, {
        method: "DELETE",
      });

      showSuccess("جشنواره حذف شد");
      await loadData();
    } catch (err) {
      handleError(err);
    }
  };

  // تنظیمات ارسال

  const saveShipping = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      await request("/admin/discounts/shipping", {
        method: "PUT",
        body: JSON.stringify({
          is_active: shipping.is_active,
          min_order_amount: Number(shipping.min_order_amount),
          shipping_cost: Number(shipping.shipping_cost),
        }),
      });

      showSuccess("تنظیمات ارسال ذخیره شد");
      await loadData();
    } catch (err) {
      handleError(err);
    } finally {
      setSaving(false);
    }
  };

  const formatPrice = (value) =>
    Number(value || 0).toLocaleString("fa-IR");

  const formatDate = (value) =>
    value
      ? new Date(value).toLocaleDateString("fa-IR")
      : "بدون محدودیت";

  const displayTypeLabel = (type) => {
    switch (type) {
      case "banner":
        return "بنرهای صفحه اصلی";
      case "collection":
        return "بخش کالکشن‌ها";
      default:
        return "نمایش داده نمی‌شود";
    }
  };

  const tabs = [
    { id: "products", title: "تخفیف محصولات", icon: "%" },
    { id: "coupons", title: "کد تخفیف", icon: "♧" },
    { id: "shipping", title: "ارسال رایگان", icon: "◇" },
    { id: "campaigns", title: "جشنواره‌ها", icon: "♡" },
  ];

  if (loading) {
    return (
      <div className="rounded-2xl bg-white p-10 text-center text-sm text-[#766461]">
        در حال دریافت اطلاعات تخفیف‌ها...
      </div>
    );
  }

  return (
    <div dir="rtl" className="space-y-6">
      <section className="rounded-[24px] bg-gradient-to-l from-[#bd7888] to-[#d7a0a9] p-7 text-white shadow-sm">
        <p className="text-xs text-white/80">بازاریابی فروشگاه</p>
        <h2 className="mt-3 text-2xl font-bold">مدیریت تخفیف‌ها</h2>
        <p className="mt-3 text-sm leading-7 text-white/90">
          تخفیف محصولات، کدهای تخفیف، ارسال رایگان و جشنواره‌های فروشگاه پشن را مدیریت کنید.
        </p>
      </section>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {success}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { title: "تخفیف محصولات", value: productDiscounts.length },
          { title: "کدهای تخفیف", value: coupons.length },
          { title: "جشنواره‌ها", value: campaigns.length },
          {
            title: "ارسال رایگان",
            value: shipping.is_active ? "فعال" : "غیرفعال",
          },
        ].map((item) => (
          <div
            key={item.title}
            className="rounded-2xl border border-[#eee7e4] bg-white p-5 shadow-sm"
          >
            <p className="text-xs text-[#766461]">{item.title}</p>
            <p className="mt-3 text-xl font-bold text-[#a9566b]">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[#eee7e4] bg-white p-2 lg:grid-cols-4">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-xl px-3 py-4 text-xs font-bold transition ${
              activeTab === tab.id
                ? "bg-[#f7e9ec] text-[#a9566b]"
                : "text-[#766461] hover:bg-[#faf5f4]"
            }`}
          >
            <span className="ml-2 text-base">{tab.icon}</span>
            {tab.title}
          </button>
        ))}
      </div>

      {/* تخفیف محصولات */}

      {activeTab === "products" && (
        <section className="space-y-5">
          <form
            onSubmit={saveProductDiscount}
            className="space-y-5 rounded-[22px] border border-[#eee7e4] bg-white p-6"
          >
            <h3 className="font-bold text-[#493b3d]">ثبت تخفیف محصول</h3>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-xs text-[#766461]">
                انتخاب محصول
                <select
                  required
                  className={inputClass}
                  value={productForm.product_id}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      product_id: e.target.value,
                    })
                  }
                >
                  <option value="">انتخاب محصول</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-2 text-xs text-[#766461]">
                نوع تخفیف
                <select
                  className={inputClass}
                  value={productForm.discount_type}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      discount_type: e.target.value,
                    })
                  }
                >
                  <option value="percent">درصدی</option>
                  <option value="fixed">مبلغ ثابت</option>
                </select>
              </label>

              <label className="space-y-2 text-xs text-[#766461]">
                مقدار تخفیف
                <input
                  required
                  type="number"
                  min="0.01"
                  max={productForm.discount_type === "percent" ? 100 : undefined}
                  step="any"
                  className={inputClass}
                  value={productForm.discount_value}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      discount_value: e.target.value,
                    })
                  }
                />
              </label>

              <label className="space-y-2 text-xs text-[#766461]">
                اتصال به جشنواره (اختیاری)
                <select
                  className={inputClass}
                  value={productForm.campaign_id}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      campaign_id: e.target.value,
                    })
                  }
                >
                  <option value="">بدون جشنواره</option>
                  {campaigns.map((campaign) => (
                    <option key={campaign.id} value={campaign.id}>
                      {campaign.title}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-2 text-xs text-[#766461]">
                شروع تخفیف
                <input
                  type="datetime-local"
                  className={inputClass}
                  value={productForm.starts_at}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      starts_at: e.target.value,
                    })
                  }
                />
              </label>

              <label className="space-y-2 text-xs text-[#766461]">
                پایان تخفیف
                <input
                  type="datetime-local"
                  className={inputClass}
                  value={productForm.ends_at}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      ends_at: e.target.value,
                    })
                  }
                />
              </label>
            </div>

            <label className="flex items-center gap-2 text-sm text-[#625250]">
              <input
                type="checkbox"
                checked={productForm.is_active}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    is_active: e.target.checked,
                  })
                }
              />
              تخفیف فعال باشد
            </label>

            <button disabled={saving} className={buttonClass}>
              {saving ? "در حال ذخیره..." : "ثبت تخفیف محصول"}
            </button>
          </form>

          <div className="overflow-hidden rounded-[22px] border border-[#eee7e4] bg-white">
            <div className="border-b border-[#eee7e4] p-5 font-bold">
              تخفیف‌های ثبت‌شده
            </div>

            {productDiscounts.length === 0 ? (
              <p className="p-6 text-sm text-[#766461]">
                هنوز تخفیفی برای محصولات ثبت نشده است.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] text-right text-xs">
                  <thead className="bg-[#faf6f5] text-[#766461]">
                    <tr>
                      <th className="p-4">محصول</th>
                      <th className="p-4">نوع</th>
                      <th className="p-4">مقدار</th>
                      <th className="p-4">وضعیت</th>
                      <th className="p-4">عملیات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {productDiscounts.map((item) => (
                      <tr key={item.id} className="border-t border-[#eee7e4]">
                        <td className="p-4 font-bold">{item.product_name}</td>
                        <td className="p-4">
                          {item.discount_type === "percent" ? "درصدی" : "مبلغ ثابت"}
                        </td>
                        <td className="p-4">
                          {item.discount_type === "percent"
                            ? `${formatPrice(item.discount_value)}٪`
                            : formatPrice(item.discount_value)}
                        </td>
                        <td className="p-4">
                          {item.is_active ? "فعال" : "غیرفعال"}
                        </td>
                        <td className="p-4">
                          <button
                            onClick={() => deleteProductDiscount(item.id)}
                            className="font-bold text-red-600"
                          >
                            حذف
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}

      {/* کدهای تخفیف */}

      {activeTab === "coupons" && (
        <section className="space-y-5">
          <form
            onSubmit={saveCoupon}
            className="space-y-5 rounded-[22px] border border-[#eee7e4] bg-white p-6"
          >
            <h3 className="font-bold text-[#493b3d]">
              {editingCoupon ? "ویرایش کد تخفیف" : "ساخت کد تخفیف"}
            </h3>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-xs text-[#766461]">
                کد تخفیف
                <input
                  required
                  className={inputClass}
                  placeholder="مثلاً PASHEN20"
                  value={couponForm.code}
                  onChange={(e) =>
                    setCouponForm({
                      ...couponForm,
                      code: e.target.value.toUpperCase(),
                    })
                  }
                />
              </label>

              <label className="space-y-2 text-xs text-[#766461]">
                نوع تخفیف
                <select
                  className={inputClass}
                  value={couponForm.discount_type}
                  onChange={(e) =>
                    setCouponForm({
                      ...couponForm,
                      discount_type: e.target.value,
                    })
                  }
                >
                  <option value="percent">درصدی</option>
                  <option value="fixed">مبلغ ثابت</option>
                </select>
              </label>

              <label className="space-y-2 text-xs text-[#766461]">
                مقدار تخفیف
                <input
                  required
                  type="number"
                  min="0.01"
                  max={couponForm.discount_type === "percent" ? 100 : undefined}
                  step="any"
                  className={inputClass}
                  value={couponForm.discount_value}
                  onChange={(e) =>
                    setCouponForm({
                      ...couponForm,
                      discount_value: e.target.value,
                    })
                  }
                />
              </label>

              <label className="space-y-2 text-xs text-[#766461]">
                حداقل مبلغ سفارش
                <input
                  type="number"
                  min="0"
                  className={inputClass}
                  value={couponForm.min_order_amount}
                  onChange={(e) =>
                    setCouponForm({
                      ...couponForm,
                      min_order_amount: e.target.value,
                    })
                  }
                />
              </label>

              <label className="space-y-2 text-xs text-[#766461]">
                سقف مبلغ تخفیف (اختیاری)
                <input
                  type="number"
                  min="0"
                  className={inputClass}
                  value={couponForm.max_discount_amount}
                  onChange={(e) =>
                    setCouponForm({
                      ...couponForm,
                      max_discount_amount: e.target.value,
                    })
                  }
                />
              </label>

              <label className="space-y-2 text-xs text-[#766461]">
                تعداد دفعات استفاده
                <input
                  type="number"
                  min="1"
                  className={inputClass}
                  placeholder="نامحدود"
                  value={couponForm.usage_limit}
                  onChange={(e) =>
                    setCouponForm({
                      ...couponForm,
                      usage_limit: e.target.value,
                    })
                  }
                />
              </label>

              <label className="space-y-2 text-xs text-[#766461]">
                شروع اعتبار
                <input
                  type="datetime-local"
                  className={inputClass}
                  value={couponForm.starts_at}
                  onChange={(e) =>
                    setCouponForm({
                      ...couponForm,
                      starts_at: e.target.value,
                    })
                  }
                />
              </label>

              <label className="space-y-2 text-xs text-[#766461]">
                پایان اعتبار
                <input
                  type="datetime-local"
                  className={inputClass}
                  value={couponForm.ends_at}
                  onChange={(e) =>
                    setCouponForm({
                      ...couponForm,
                      ends_at: e.target.value,
                    })
                  }
                />
              </label>
            </div>

            <label className="flex items-center gap-2 text-sm text-[#625250]">
              <input
                type="checkbox"
                checked={couponForm.is_active}
                onChange={(e) =>
                  setCouponForm({
                    ...couponForm,
                    is_active: e.target.checked,
                  })
                }
              />
              کد تخفیف فعال باشد
            </label>

            <div className="flex flex-wrap gap-3">
              <button disabled={saving} className={buttonClass}>
                {saving ? "در حال ذخیره..." : "ذخیره کد تخفیف"}
              </button>

              {editingCoupon && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCoupon(null);
                    setCouponForm(emptyCoupon);
                  }}
                  className="rounded-xl border border-[#eee3e1] px-5 py-3 text-sm"
                >
                  انصراف از ویرایش
                </button>
              )}
            </div>
          </form>

          <div className="overflow-hidden rounded-[22px] border border-[#eee7e4] bg-white">
            <div className="border-b border-[#eee7e4] p-5 font-bold">
              کدهای تخفیف
            </div>

            {coupons.length === 0 ? (
              <p className="p-6 text-sm text-[#766461]">
                هنوز کد تخفیفی ثبت نشده است.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-right text-xs">
                  <thead className="bg-[#faf6f5] text-[#766461]">
                    <tr>
                      <th className="p-4">کد</th>
                      <th className="p-4">مقدار</th>
                      <th className="p-4">حداقل سفارش</th>
                      <th className="p-4">استفاده</th>
                      <th className="p-4">عملیات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {coupons.map((coupon) => (
                      <tr key={coupon.id} className="border-t border-[#eee7e4]">
                        <td className="p-4 font-bold">{coupon.code}</td>
                        <td className="p-4">
                          {coupon.discount_type === "percent"
                            ? `${formatPrice(coupon.discount_value)}٪`
                            : formatPrice(coupon.discount_value)}
                        </td>
                        <td className="p-4">
                          {formatPrice(coupon.min_order_amount)}
                        </td>
                        <td className="p-4">
                          {coupon.usage_count || 0} / {coupon.usage_limit || "∞"}
                        </td>
                        <td className="p-4">
                          <div className="flex gap-3">
                            <button
                              onClick={() => editCoupon(coupon)}
                              className="font-bold text-[#a9566b]"
                            >
                              ویرایش
                            </button>
                            <button
                              onClick={() => deleteCoupon(coupon.id)}
                              className="font-bold text-red-600"
                            >
                              حذف
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}

      {/* تنظیمات ارسال */}

      {activeTab === "shipping" && (
        <form
          onSubmit={saveShipping}
          className="space-y-6 rounded-[22px] border border-[#eee7e4] bg-white p-6"
        >
          <div>
            <h3 className="font-bold text-[#493b3d]">تنظیم ارسال رایگان</h3>
            <p className="mt-2 text-xs leading-6 text-[#766461]">
              می‌توانید ارسال رایگان را برای سفارش‌هایی که به حداقل مبلغ مشخصی می‌رسند فعال کنید.
            </p>
          </div>

          <label className="flex items-center gap-3 rounded-xl bg-[#faf6f5] p-4 text-sm">
            <input
              type="checkbox"
              checked={shipping.is_active}
              onChange={(e) =>
                setShipping({
                  ...shipping,
                  is_active: e.target.checked,
                })
              }
            />
            فعال‌سازی ارسال رایگان
          </label>

          <label className="block space-y-2 text-xs text-[#766461]">
            حداقل مبلغ سفارش برای ارسال رایگان
            <input
              type="number"
              min="0"
              required
              className={inputClass}
              value={shipping.min_order_amount}
              onChange={(e) =>
                setShipping({
                  ...shipping,
                  min_order_amount: e.target.value,
                })
              }
            />
          </label>

          <label className="block space-y-2 text-xs text-[#766461]">
            هزینه ارسال عادی (تومان)
            <input
              type="number"
              min="0"
              required
              className={inputClass}
              value={shipping.shipping_cost ?? ""}
              onChange={(e) =>
                setShipping({
                  ...shipping,
                  shipping_cost: e.target.value,
                })
              }
            />
          </label>

          <button disabled={saving} className={buttonClass}>
            {saving ? "در حال ذخیره..." : "ذخیره تنظیمات ارسال"}
          </button>
        </form>
      )}

      {/* جشنواره‌ها */}

      {activeTab === "campaigns" && (
        <section className="space-y-5">
          <form
            onSubmit={saveCampaign}
            className="space-y-5 rounded-[22px] border border-[#eee7e4] bg-white p-6"
          >
            <h3 className="font-bold text-[#493b3d]">
              {editingCampaign ? "ویرایش جشنواره" : "ایجاد جشنواره جدید"}
            </h3>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-xs text-[#766461]">
                عنوان جشنواره
                <input
                  required
                  className={inputClass}
                  value={campaignForm.title}
                  onChange={(e) =>
                    setCampaignForm({
                      ...campaignForm,
                      title: e.target.value,
                    })
                  }
                />
              </label>

              <label className="space-y-2 text-xs text-[#766461]">
                محل نمایش جشنواره در سایت
                <select
                  required
                  className={inputClass}
                  value={campaignForm.display_type}
                  onChange={(e) =>
                    setCampaignForm({
                      ...campaignForm,
                      display_type: e.target.value,
                    })
                  }
                >
                  <option value="none">نمایش داده نشود</option>
                  <option value="banner">بنرهای صفحه اصلی</option>
                  <option value="collection">بخش کالکشن‌های سایت</option>
                </select>
              </label>

              {true && (
                <div className="space-y-3 md:col-span-2">
                  <label className="block space-y-2 text-xs text-[#766461]">
                    تصویر اختصاصی بنر جشنواره

                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingBanner}
                      className={inputClass}
                      onChange={(e) => {
                        const file = e.target.files?.[0];

                        if (file) {
                          uploadCampaignBanner(file);
                        }

                        e.target.value = "";
                      }}
                    />
                  </label>

                  <p className="text-xs text-[#766461]">
                    حداکثر حجم تصویر ۵ مگابایت است.
                  </p>

                  {uploadingBanner && (
                    <p className="text-sm text-[#a9566b]">
                      در حال آپلود تصویر...
                    </p>
                  )}

                  {campaignForm.banner_image && (
                    <div className="space-y-2">
                      <img
                        src={`${API.replace("/api", "")}${campaignForm.banner_image}`}
                        alt="پیش‌نمایش بنر جشنواره"
                        className="h-48 w-full rounded-xl border border-[#eee7e4] object-cover"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setCampaignForm((prev) => ({
                            ...prev,
                            banner_image: "",
                          }))
                        }
                        className="text-xs font-bold text-red-600"
                      >
                        حذف تصویر انتخاب‌شده
                      </button>
                    </div>
                  )}
                </div>
              )}

              <label className="space-y-2 text-xs text-[#766461]">
                اتصال به بنر صفحه اصلی (اختیاری)
                <select
                  className={inputClass}
                  value={campaignForm.banner_id}
                  onChange={(e) =>
                    setCampaignForm({
                      ...campaignForm,
                      banner_id: e.target.value,
                    })
                  }
                >
                  <option value="">بدون اتصال به بنر</option>
                  {banners.map((banner) => (
                    <option key={banner.id} value={banner.id}>
                      {banner.title || `بنر شماره ${banner.id}`}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-2 text-xs text-[#766461]">
                اتصال به کالکشن (اختیاری)
                <select
                  className={inputClass}
                  value={campaignForm.collection_id}
                  onChange={(e) =>
                    setCampaignForm({
                      ...campaignForm,
                      collection_id: e.target.value,
                    })
                  }
                >
                  <option value="">بدون اتصال به کالکشن</option>
                  {collections.map((collection) => (
                    <option key={collection.id} value={collection.id}>
                      {collection.title}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-2 text-xs text-[#766461] md:col-span-2">
                توضیحات جشنواره
                <textarea
                  rows="3"
                  className={inputClass}
                  value={campaignForm.description}
                  onChange={(e) =>
                    setCampaignForm({
                      ...campaignForm,
                      description: e.target.value,
                    })
                  }
                />
              </label>

              <label className="space-y-2 text-xs text-[#766461]">
                تاریخ شروع
                <input
                  type="datetime-local"
                  className={inputClass}
                  value={campaignForm.starts_at}
                  onChange={(e) =>
                    setCampaignForm({
                      ...campaignForm,
                      starts_at: e.target.value,
                    })
                  }
                />
              </label>

              <label className="space-y-2 text-xs text-[#766461]">
                تاریخ پایان
                <input
                  type="datetime-local"
                  className={inputClass}
                  value={campaignForm.ends_at}
                  onChange={(e) =>
                    setCampaignForm({
                      ...campaignForm,
                      ends_at: e.target.value,
                    })
                  }
                />
              </label>
            </div>

            {/* انتخاب محصولات جشنواره */}

            <div className="space-y-4 rounded-2xl border border-[#eee3e1] bg-[#fdfafa] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="font-bold text-[#493b3d]">
                    محصولات مشمول جشنواره
                  </h4>
                  <p className="mt-1 text-xs text-[#766461]">
                    برای هر محصول می‌توانید نوع و مقدار تخفیف جداگانه تعیین کنید.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={addCampaignProduct}
                  className="rounded-xl border border-[#bd7888] px-4 py-2 text-xs font-bold text-[#a9566b] transition hover:bg-[#f7e9ec]"
                >
                  + افزودن محصول
                </button>
              </div>

              {campaignProducts.length === 0 && (
                <p className="rounded-xl bg-white p-4 text-center text-xs text-[#766461]">
                  هنوز محصولی به این جشنواره اضافه نشده است.
                </p>
              )}

              {campaignProducts.map((item, index) => (
                <div
                  key={index}
                  className="grid gap-3 rounded-xl border border-[#eee7e4] bg-white p-4 md:grid-cols-4"
                >
                  <label className="space-y-2 text-xs text-[#766461] md:col-span-2">
                    انتخاب محصول
                    <select
                      required
                      className={inputClass}
                      value={item.product_id}
                      onChange={(e) =>
                        updateCampaignProduct(
                          index,
                          "product_id",
                          e.target.value
                        )
                      }
                    >
                      <option value="">انتخاب محصول</option>

                      {products.map((product) => {
                        const selectedElsewhere = campaignProducts.some(
                          (other, otherIndex) =>
                            otherIndex !== index &&
                            String(other.product_id) === String(product.id)
                        );

                        return (
                          <option
                            key={product.id}
                            value={product.id}
                            disabled={selectedElsewhere}
                          >
                            {product.name}
                            {selectedElsewhere ? " (انتخاب شده)" : ""}
                          </option>
                        );
                      })}
                    </select>
                  </label>

                  <label className="space-y-2 text-xs text-[#766461]">
                    نوع تخفیف
                    <select
                      className={inputClass}
                      value={item.discount_type}
                      onChange={(e) =>
                        updateCampaignProduct(
                          index,
                          "discount_type",
                          e.target.value
                        )
                      }
                    >
                      <option value="percent">درصدی</option>
                      <option value="fixed">مبلغ ثابت</option>
                    </select>
                  </label>

                  <label className="space-y-2 text-xs text-[#766461]">
                    مقدار تخفیف
                    <input
                      required
                      type="number"
                      min="0.01"
                      max={item.discount_type === "percent" ? 100 : undefined}
                      step="any"
                      className={inputClass}
                      placeholder={
                        item.discount_type === "percent"
                          ? "مثلاً ۳۰"
                          : "مبلغ به تومان"
                      }
                      value={item.discount_value}
                      onChange={(e) =>
                        updateCampaignProduct(
                          index,
                          "discount_value",
                          e.target.value
                        )
                      }
                    />
                  </label>

                  <div className="md:col-span-4">
                    <button
                      type="button"
                      onClick={() => removeCampaignProduct(index)}
                      className="text-xs font-bold text-red-600 hover:text-red-800"
                    >
                      حذف این محصول از جشنواره
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <label className="flex items-center gap-2 text-sm text-[#625250]">
              <input
                type="checkbox"
                checked={campaignForm.is_active}
                onChange={(e) =>
                  setCampaignForm({
                    ...campaignForm,
                    is_active: e.target.checked,
                  })
                }
              />
              جشنواره فعال باشد
            </label>

            <div className="flex flex-wrap gap-3">
              <button
                disabled={saving || uploadingBanner}
                className={buttonClass}
              >
                {uploadingBanner
                  ? "در حال آپلود تصویر..."
                  : saving
                    ? "در حال ذخیره..."
                    : "ذخیره جشنواره"}
              </button>

              {editingCampaign && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCampaign(null);
                    setCampaignForm(emptyCampaign);
                    setCampaignProducts([]);
                  }}
                  className="rounded-xl border border-[#eee3e1] px-5 py-3 text-sm"
                >
                  انصراف از ویرایش
                </button>
              )}
            </div>
          </form>

          {/* فهرست جشنواره‌ها */}

          <div className="space-y-3">
            {campaigns.length === 0 ? (
              <div className="rounded-2xl border border-[#eee7e4] bg-white p-6 text-sm text-[#766461]">
                هنوز جشنواره‌ای ایجاد نشده است.
              </div>
            ) : (
              campaigns.map((campaign) => (
                <div
                  key={campaign.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#eee7e4] bg-white p-5"
                >
                  <div>
                    <h4 className="font-bold text-[#493b3d]">
                      {campaign.title}
                    </h4>

                    {campaign.banner_image && (
                      <img
                        src={`${API.replace("/api", "")}${campaign.banner_image}`}
                        alt={campaign.title}
                        className="mt-3 h-24 w-40 rounded-lg object-cover"
                      />
                    )}

                    <p className="mt-2 text-xs text-[#766461]">
                      شروع: {formatDate(campaign.starts_at)} | پایان:{" "}
                      {formatDate(campaign.ends_at)}
                    </p>

                    <p className="mt-1 text-xs text-[#766461]">
                      وضعیت: {campaign.is_active ? "فعال" : "غیرفعال"}
                    </p>

                    <p className="mt-1 text-xs text-[#766461]">
                      محل نمایش: {displayTypeLabel(campaign.display_type)}
                    </p>

                    <p className="mt-1 text-xs text-[#766461]">
                      تعداد محصولات: {(campaign.products || []).length}
                    </p>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={() => editCampaign(campaign)}
                      className="text-xs font-bold text-[#a9566b]"
                    >
                      ویرایش
                    </button>

                    <button
                      onClick={() => deleteCampaign(campaign.id)}
                      className="text-xs font-bold text-red-600"
                    >
                      حذف
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}
    </div>
  );
}

export default AdminDiscounts;
