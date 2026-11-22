
import { useContext, useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiUser,
  FiPhone,
  FiMapPin,
  FiShoppingBag,
  FiArrowLeft,
  FiShield,
} from "react-icons/fi";
import { CartContext } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const EMPTY_FORM = {
  fullName: "",
  phone: "",
  province: "",
  city: "",
  address: "",
  postalCode: "",
};

function normalizeDigits(value = "") {
  return String(value)
    .replace(/[۰-۹]/g, (digit) =>
      String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit))
    )
    .replace(/[٠-٩]/g, (digit) =>
      String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))
    );
}

function Checkout() {
  const navigate = useNavigate();
  const { user, isLoggedIn } = useAuth();
  const { cartItems } = useContext(CartContext);

  const [couponCode, setCouponCode] = useState("");
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponMessage, setCouponMessage] = useState("");
  const [couponApplied, setCouponApplied] = useState(false);

  const [shippingSettings, setShippingSettings] = useState(null);
  const [shippingSettingsError, setShippingSettingsError] = useState(false);

  const [formData, setFormData] = useState(() => {
    try {
      const savedForm = localStorage.getItem("poshen-checkout-form");

      return savedForm
        ? { ...EMPTY_FORM, ...JSON.parse(savedForm) }
        : { ...EMPTY_FORM };
    } catch {
      return { ...EMPTY_FORM };
    }
  });

  const [addresses, setAddresses] = useState([]);
  const [showSavedAddresses, setShowSavedAddresses] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // محاسبه قیمت محصولات
  const totalPrice = cartItems.reduce(
    (total, item) =>
      total + Number(item.priceValue || 0) * Number(item.quantity || 0),
    0
  );

  // بررسی شرایط ارسال رایگان
  const freeShipping =
    shippingSettings?.is_active === true &&
    totalPrice >= Number(shippingSettings.min_order_amount || 0);

  // محاسبه هزینه ارسال عادی یا رایگان
  const shippingCost = shippingSettings
    ? freeShipping
      ? 0
      : Number(shippingSettings.shipping_cost || 0)
    : 0;

  // محاسبه مبلغ نهایی سفارش
  const finalTotal =
    Math.max(0, totalPrice - couponDiscount) + shippingCost;

  const totalItems = cartItems.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0
  );

  const formatPrice = (price) =>
    `${Number(price).toLocaleString("fa-IR")} تومان`;

  const inputClass =
    "w-full rounded-lg border border-[#E9DAD5] bg-[#FFFCFA] px-4 py-3 text-sm text-[#3B3030] outline-none transition placeholder:text-[#B3A4A0] focus:border-[#C98F92] focus:ring-2 focus:ring-[#C98F92]/10";

  // دریافت تنظیمات ارسال از سرور
  useEffect(() => {
    let isMounted = true;

    async function loadShippingSettings() {
      try {
        const response = await fetch(`${API_URL}/api/shipping-settings`);
        const data = await response.json().catch(() => ({}));

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "دریافت تنظیمات ارسال انجام نشد"
          );
        }

        if (isMounted) {
          setShippingSettings(data.shipping);
          setShippingSettingsError(false);
        }
      } catch (error) {
        console.error("Shipping settings error:", error);

        if (isMounted) {
          setShippingSettingsError(true);
        }
      }
    }

    loadShippingSettings();

    return () => {
      isMounted = false;
    };
  }, []);

  // ذخیره اطلاعات فرم برای حفظ آن هنگام ورود یا خروج از صفحه
  useEffect(() => {
    localStorage.setItem(
      "poshen-checkout-form",
      JSON.stringify(formData)
    );
  }, [formData]);

  // دریافت خودکار آدرس‌ها و انتخاب آدرس پیش‌فرض
  useEffect(() => {
    if (!isLoggedIn || !user?.token) return;

    let isMounted = true;

    async function loadDefaultAddress() {
      try {
        setLoadingAddresses(true);

        const response = await fetch(`${API_URL}/api/addresses`, {
          headers: {
            Authorization: `Bearer ${user.token}`,
          },
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "دریافت آدرس‌های ذخیره‌شده انجام نشد."
          );
        }

        if (!isMounted) return;

        const receivedAddresses = Array.isArray(data.addresses)
          ? data.addresses
          : [];

        setAddresses(receivedAddresses);

        if (receivedAddresses.length === 0) return;

        // اولویت با آدرس پیش‌فرض است؛ اگر وجود نداشت، اولین آدرس انتخاب می‌شود.
        const defaultAddress =
          receivedAddresses.find(
            (address) =>
              address.is_default === true ||
              address.is_default === "true"
          ) || receivedAddresses[0];

        // اگر کاربر قبل از ورود اطلاعاتی در فرم وارد کرده،
        // اطلاعات او را با آدرس ذخیره‌شده جایگزین نمی‌کنیم.
        const savedForm = localStorage.getItem(
          "poshen-checkout-form"
        );

        let hasPreviousForm = false;

        try {
          const parsedForm = savedForm
            ? JSON.parse(savedForm)
            : {};

          hasPreviousForm = Object.values(parsedForm).some(
            (value) => String(value || "").trim() !== ""
          );
        } catch {
          hasPreviousForm = false;
        }

        if (!hasPreviousForm) {
          handleAddressSelect(defaultAddress);
        }
      } catch (err) {
        console.error("Load default address error:", err);

        if (isMounted) {
          setError(
            err.message || "دریافت آدرس پیش‌فرض انجام نشد."
          );
        }
      } finally {
        if (isMounted) {
          setLoadingAddresses(false);
        }
      }
    }

    loadDefaultAddress();

    return () => {
      isMounted = false;
    };
  }, [isLoggedIn, user?.token]);

  // دریافت آدرس‌های ذخیره‌شده
  async function fetchSavedAddresses() {
    if (!isLoggedIn || !user?.token) {
      setError("برای مشاهده آدرس‌های ذخیره‌شده ابتدا وارد حساب شو.");
      return;
    }

    if (showSavedAddresses) {
      setShowSavedAddresses(false);
      return;
    }

    try {
      setLoadingAddresses(true);
      setError("");

      const response = await fetch(`${API_URL}/api/addresses`, {
        headers: {
          Authorization: `Bearer ${user.token}`,
        },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "دریافت آدرس‌های ذخیره‌شده انجام نشد."
        );
      }

      const receivedAddresses = Array.isArray(data.addresses)
        ? data.addresses
        : [];

      setAddresses(receivedAddresses);
      setShowSavedAddresses(true);
    } catch (err) {
      console.error("Fetch saved addresses error:", err);
      setError(
        err.message || "دریافت آدرس‌ها با خطا مواجه شد."
      );
    } finally {
      setLoadingAddresses(false);
    }
  }

  // انتخاب آدرس ذخیره‌شده و پر کردن فرم
  function handleAddressSelect(selectedAddress) {
    setSelectedAddressId(String(selectedAddress.id));

    setFormData({
      fullName: selectedAddress.recipient_name || "",
      phone: selectedAddress.recipient_phone || "",
      province: selectedAddress.province || "",
      city: selectedAddress.city || "",
      address: selectedAddress.full_address || "",
      postalCode: selectedAddress.postal_code || "",
    });

    setShowSavedAddresses(false);
    setError("");
  }

  // تغییر اطلاعات فرم
  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));

    // با تغییر اطلاعات، انتخاب آدرس قبلی لغو می‌شود.
    if (
      [
        "fullName",
        "phone",
        "province",
        "city",
        "address",
        "postalCode",
      ].includes(name)
    ) {
      setSelectedAddressId("");
    }

    setError("");
  }

  // اعمال کد تخفیف
  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) {
      setCouponMessage("لطفاً کد تخفیف را وارد کن");
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/api/discounts/validate-coupon`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            code: couponCode.trim(),
            order_amount: totalPrice,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        setCouponApplied(false);
        setCouponDiscount(0);
        setCouponMessage(data.message || "کد تخفیف معتبر نیست");
        return;
      }

      setCouponApplied(true);
      setCouponDiscount(Number(data.discount_amount));
      setCouponMessage("کد تخفیف با موفقیت اعمال شد");
    } catch (error) {
      console.error("Coupon error:", error);
      setCouponMessage("خطا در بررسی کد تخفیف");
    }
  };

  // ثبت سفارش
  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const normalizedPhone = normalizeDigits(formData.phone).trim();

    const normalizedPostalCode = normalizeDigits(
      formData.postalCode
    ).trim();

    if (!/^09\d{9}$/.test(normalizedPhone)) {
      setError("لطفاً شماره موبایل معتبر وارد کن.");
      return;
    }

    if (
      normalizedPostalCode &&
      !/^\d{10}$/.test(normalizedPostalCode)
    ) {
      setError("کد پستی باید ۱۰ رقم باشد.");
      return;
    }

    if (cartItems.length === 0) {
      setError("سبد خریدت خالیه.");
      return;
    }

    const updatedForm = {
      ...formData,
      phone: normalizedPhone,
      postalCode: normalizedPostalCode,
    };

    // حفظ اطلاعات فرم
    localStorage.setItem(
      "poshen-checkout-form",
      JSON.stringify(updatedForm)
    );

    // کاربر مهمان باید ابتدا وارد حساب شود.
    if (!isLoggedIn) {
      navigate("/login", {
        state: { from: "/checkout" },
      });
      return;
    }

    if (!user?.token) {
      setError(
        "اطلاعات ورود معتبر نیست. لطفاً دوباره وارد حساب شو."
      );
      return;
    }

    try {
      setSubmitting(true);

      let addressId = selectedAddressId;
      let savedAddress = null;

      // اگر آدرس قبلاً انتخاب شده، اطلاعات آن را پیدا می‌کنیم.
      if (addressId) {
        savedAddress =
          addresses.find(
            (address) =>
              String(address.id) === String(addressId)
          ) || null;
      }

      // اگر آدرسی انتخاب نشده، آدرس جدید ذخیره می‌شود.
      if (!addressId) {
        const addressResponse = await fetch(
          `${API_URL}/api/addresses`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${user.token}`,
            },
            body: JSON.stringify({
              recipient_name: updatedForm.fullName.trim(),
              recipient_phone: normalizedPhone,
              province: updatedForm.province.trim(),
              city: updatedForm.city.trim(),
              postal_code: normalizedPostalCode,
              full_address: updatedForm.address.trim(),
            }),
          }
        );

        const addressData = await addressResponse
          .json()
          .catch(() => ({}));

        if (
          !addressResponse.ok ||
          !addressData.success ||
          !addressData.address?.id
        ) {
          throw new Error(
            addressData.message ||
              "ذخیره آدرس انجام نشد. دوباره تلاش کن."
          );
        }

        savedAddress = addressData.address;
        addressId = String(savedAddress.id);
      }

      // اطلاعات نهایی گیرنده برای صفحه موفقیت
      const deliveryAddress = {
        recipient_name:
          savedAddress?.recipient_name ||
          updatedForm.fullName.trim(),

        recipient_phone:
          savedAddress?.recipient_phone ||
          normalizedPhone,

        province:
          savedAddress?.province ||
          updatedForm.province.trim(),

        city:
          savedAddress?.city ||
          updatedForm.city.trim(),

        full_address:
          savedAddress?.full_address ||
          updatedForm.address.trim(),

        postal_code:
          savedAddress?.postal_code ||
          normalizedPostalCode ||
          "",
      };

      // آماده‌سازی محصولات سفارش
      const orderItems = cartItems.map((item) => {
        const productId = item.productId ?? item.id;
        const variantId = item.variantId;

        if (!productId) {
          throw new Error(
            "شناسه یکی از محصولات سبد خرید معتبر نیست."
          );
        }

        if (!variantId) {
          throw new Error(
            `شناسه تنوع محصول ${item.productName} معتبر نیست. لطفاً محصول را دوباره به سبد خرید اضافه کن.`
          );
        }

        return {
          productId,
          variantId,
          quantity: Number(item.quantity),
          productVariant: [
            item.selectedColor?.name,
            item.selectedSize,
          ]
            .filter(Boolean)
            .join(" - "),
        };
      });

      // ارسال سفارش به بک‌اند
      const orderResponse = await fetch(
        `${API_URL}/api/orders`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${user.token}`,
          },
          body: JSON.stringify({
            addressId,
            items: orderItems,
            couponCode: couponApplied ? couponCode.trim() : null,
          }),
        }
      );

      const orderData = await orderResponse
        .json()
        .catch(() => ({}));

      if (!orderResponse.ok || !orderData.success) {
        throw new Error(
          orderData.message ||
            "ثبت سفارش انجام نشد. دوباره تلاش کن."
        );
      }

      // پاک کردن اطلاعات موقت فرم
      localStorage.removeItem("poshen-checkout-form");

      const order = orderData.order || orderData;

      // انتقال سفارش همراه با اطلاعات کامل گیرنده
      navigate("/order-success", {
        state: {
          order: {
            ...order,
            address: deliveryAddress,
            items: Array.isArray(orderData.items)
              ? orderData.items
              : Array.isArray(order.items)
                ? order.items
                : order.items,
          },
        },
      });
    } catch (err) {
      console.error("Checkout error:", err);

      setError(
        err.message || "ثبت سفارش با خطا مواجه شد. دوباره تلاش کن."
      );
    } finally {
      setSubmitting(false);
    }
  }

  // نمایش سبد خرید خالی
  if (cartItems.length === 0) {
    return (
      <section
        dir="rtl"
        className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-4 text-center"
      >
        <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-[#F9E9E8]">
          <FiShoppingBag size={30} className="text-[#A9686C]" />
        </div>

        <h1 className="text-2xl font-semibold text-[#3B3030]">
          سبد خریدت خالیه
        </h1>

        <p className="mt-3 text-sm leading-7 text-[#857676]">
          برای ادامه ثبت سفارش، اول محصولات موردعلاقه‌ات رو انتخاب کن.
        </p>

        <Link
          to="/products"
          className="mt-6 rounded-lg bg-[#C98F92] px-7 py-3 text-sm text-white transition hover:bg-[#A9686C]"
        >
          مشاهده محصولات
        </Link>
      </section>
    );
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#FFF9F5] px-4 py-8 md:px-8 md:py-12 lg:px-12 lg:py-14"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 border-b border-[#E9DAD5] pb-6 md:mb-10">
          <p className="mb-2 text-xs font-medium tracking-[0.18em] text-[#A9686C]">
            POSHEN / CHECKOUT
          </p>

          <h1 className="text-2xl font-semibold text-[#3B3030] md:text-3xl">
            تکمیل سفارش
          </h1>

          <p className="mt-3 text-sm leading-7 text-[#857676]">
            اطلاعات ارسال رو وارد کن تا سفارش موردعلاقه‌ات رو آماده کنیم.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-[#857676]">
            <span className="flex items-center gap-2 text-[#A9686C]">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F3DEDC]">
                ۱
              </span>
              اطلاعات ارسال
            </span>

            <span className="text-[#D6C5C0]">ــــــ</span>

            <span className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#E9DAD5]">
                ۲
              </span>
              پرداخت
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
          <section className="rounded-2xl border border-[#E9DAD5] bg-white p-5 shadow-sm sm:p-7 lg:col-span-7 lg:p-9">
            <div className="mb-7 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F9E9E8] text-[#A9686C]">
                <FiUser size={21} />
              </div>

              <div>
                <h2 className="font-semibold text-[#3B3030]">
                  اطلاعات گیرنده
                </h2>

                <p className="mt-1 text-xs text-[#857676]">
                  فیلدهای ستاره‌دار ضروری هستند.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="fullName"
                  className="mb-2 block text-sm font-medium text-[#3B3030]"
                >
                  نام و نام خانوادگی *
                </label>

                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  value={formData.fullName}
                  onChange={handleChange}
                  required
                  placeholder="نام کامل گیرنده"
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="phone"
                  className="mb-2 block text-sm font-medium text-[#3B3030]"
                >
                  شماره موبایل *
                </label>

                <div className="relative">
                  <FiPhone
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#B3A4A0]"
                    size={17}
                  />

                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    dir="rtl"
                    value={formData.phone}
                    onChange={handleChange}
                    required
                    placeholder="09123456789"
                    className={`${inputClass} pr-11`}
                  />
                </div>
              </div>

              <div className="border-t border-[#F0E5E1] pt-6">
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F9E9E8] text-[#A9686C]">
                    <FiMapPin size={20} />
                  </div>

                  <div>
                    <h2 className="font-semibold text-[#3B3030]">
                      آدرس تحویل سفارش
                    </h2>

                    <p className="mt-1 text-xs text-[#857676]">
                      آدرس دقیق برای ارسال راحت‌تر
                    </p>
                  </div>
                </div>

                {isLoggedIn && (
                  <div className="mb-6">
                    <button
                      type="button"
                      onClick={fetchSavedAddresses}
                      disabled={loadingAddresses}
                      className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#C98F92] bg-[#FFF9F5] px-4 py-3 text-sm font-medium text-[#A9686C] transition hover:bg-[#F9E9E8] disabled:opacity-60"
                    >
                      <FiMapPin size={18} />

                      {loadingAddresses
                        ? "در حال دریافت آدرس‌ها..."
                        : showSavedAddresses
                          ? "بستن فهرست آدرس‌ها"
                          : "مشاهده آدرس‌های من"}
                    </button>
                  </div>
                )}

                {showSavedAddresses && (
                  <div className="mb-6 rounded-xl border border-[#E9DAD5] bg-[#FFFCFA] p-4">
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="font-semibold text-[#3B3030]">
                        آدرس‌های ذخیره‌شده من
                      </h3>

                      <button
                        type="button"
                        onClick={() => setShowSavedAddresses(false)}
                        className="text-sm text-[#A9686C] hover:text-[#3B3030]"
                      >
                        بستن
                      </button>
                    </div>

                    {addresses.length > 0 ? (
                      <div className="max-h-80 space-y-3 overflow-y-auto">
                        {addresses.map((address) => (
                          <button
                            key={address.id}
                            type="button"
                            onClick={() => handleAddressSelect(address)}
                            className={`w-full rounded-lg border p-4 text-right transition ${
                              selectedAddressId === String(address.id)
                                ? "border-[#C98F92] bg-[#F9E9E8]"
                                : "border-[#E9DAD5] bg-white hover:border-[#C98F92]"
                            }`}
                          >
                            <div className="mb-2 flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-[#3B3030]">
                                {address.city || "شهر ثبت نشده"}
                              </span>

                              <div className="flex items-center gap-2">
                                {address.is_default && (
                                  <span className="text-xs text-[#A9686C]">
                                    پیش‌فرض
                                  </span>
                                )}

                                {selectedAddressId === String(address.id) && (
                                  <span className="text-xs font-medium text-[#A9686C]">
                                    انتخاب شده
                                  </span>
                                )}
                              </div>
                            </div>

                            <p className="text-xs leading-6 text-[#857676]">
                              {address.province}، {address.city}،{" "}
                              {address.full_address}
                            </p>

                            <p className="mt-2 text-xs text-[#857676]">
                              گیرنده: {address.recipient_name}
                            </p>

                            <p className="mt-1 text-xs text-[#857676]">
                              موبایل: {address.recipient_phone}
                            </p>

                            {address.postal_code && (
                              <p className="mt-1 text-xs text-[#857676]">
                                کد پستی: {address.postal_code}
                              </p>
                            )}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm leading-7 text-[#857676]">
                        هنوز آدرسی در حساب کاربری‌ات ذخیره نکرده‌ای.
                      </p>
                    )}
                  </div>
                )}

                <div className="mb-5">
                  <label
                    htmlFor="province"
                    className="mb-2 block text-sm font-medium text-[#3B3030]"
                  >
                    استان *
                  </label>

                  <input
                    id="province"
                    name="province"
                    type="text"
                    autoComplete="address-level1"
                    value={formData.province}
                    onChange={handleChange}
                    required
                    placeholder="نام استان"
                    className={inputClass}
                  />
                </div>

                <div className="mb-5">
                  <label
                    htmlFor="city"
                    className="mb-2 block text-sm font-medium text-[#3B3030]"
                  >
                    شهر *
                  </label>

                  <input
                    id="city"
                    name="city"
                    type="text"
                    autoComplete="address-level2"
                    value={formData.city}
                    onChange={handleChange}
                    required
                    placeholder="نام شهر"
                    className={inputClass}
                  />
                </div>

                <div className="mb-5">
                  <label
                    htmlFor="address"
                    className="mb-2 block text-sm font-medium text-[#3B3030]"
                  >
                    آدرس کامل *
                  </label>

                  <textarea
                    id="address"
                    name="address"
                    autoComplete="street-address"
                    value={formData.address}
                    onChange={handleChange}
                    required
                    rows={4}
                    placeholder="خیابان، کوچه، پلاک و واحد"
                    className={`${inputClass} resize-y`}
                  />
                </div>

                <div>
                  <label
                    htmlFor="postalCode"
                    className="mb-2 block text-sm font-medium text-[#3B3030]"
                  >
                    کد پستی
                  </label>

                  <input
                    id="postalCode"
                    name="postalCode"
                    type="text"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    value={formData.postalCode}
                    onChange={handleChange}
                    placeholder="کد پستی ۱۰ رقمی"
                    className={inputClass}
                  />
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg bg-red-50 px-4 py-3 text-sm leading-6 text-red-600"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || loadingAddresses}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#C98F92] px-5 py-4 text-sm font-medium text-white transition hover:bg-[#A9686C] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting
                  ? "در حال ثبت اطلاعات..."
                  : isLoggedIn
                    ? "ثبت سفارش"
                    : "ورود و ادامه ثبت سفارش"}

                {!submitting && <FiArrowLeft size={17} />}
              </button>

              <p className="text-center text-xs leading-6 text-[#857676]">
                {isLoggedIn
                  ? "پس از ذخیره آدرس، سفارش برای ثبت نهایی به سرور ارسال می‌شود."
                  : "برای ثبت سفارش ابتدا وارد حساب کاربری شو. اطلاعات این فرم حفظ می‌شود."}
              </p>
            </form>
          </section>

          {/* خلاصه سفارش */}
          <aside className="h-fit rounded-2xl border border-[#E9DAD5] bg-white p-5 shadow-sm sm:p-7 lg:sticky lg:top-28 lg:col-span-5">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#3B3030]">
                خلاصه سفارش
              </h2>

              <span className="rounded-full bg-[#F9E9E8] px-3 py-1.5 text-xs text-[#A9686C]">
                {totalItems.toLocaleString("fa-IR")} عدد
              </span>
            </div>

            <div className="max-h-[360px] space-y-5 overflow-y-auto pt-2">
              {cartItems.map((item) => (
                <div
                  key={item.variantId}
                  className="flex gap-4"
                >
                  <div className="relative shrink-0">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.productName || "محصول"}
                        className="h-24 w-20 rounded-xl bg-[#F9E9E8] object-cover"
                      />
                    ) : (
                      <div className="flex h-24 w-20 items-center justify-center rounded-xl bg-[#F9E9E8] text-xs text-[#A9686C]">
                        بدون تصویر
                      </div>
                    )}

                    <span className="absolute -left-2 -top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-[#C98F92] px-1 text-xs text-white">
                      {Number(item.quantity).toLocaleString("fa-IR")}
                    </span>
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-center">
                    <h3 className="text-sm font-medium text-[#3B3030]">
                      {item.productName}
                    </h3>

                    <p className="mt-2 text-xs text-[#857676]">
                      رنگ: {item.selectedColor?.name || "انتخاب نشده"}
                    </p>

                    <p className="mt-1 text-xs text-[#857676]">
                      سایز: {item.selectedSize || "انتخاب نشده"}
                    </p>

                    <p className="mt-3 text-sm font-semibold text-[#A9686C]">
                      {formatPrice(
                        Number(item.priceValue || 0) *
                          Number(item.quantity || 0)
                      )}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="my-6 border-t border-dashed border-[#E9DAD5]" />

            <div className="space-y-4 text-sm">
              <div className="flex items-center justify-between gap-3 text-[#857676]">
                <span>تعداد کل محصولات</span>
                <span>{totalItems.toLocaleString("fa-IR")} عدد</span>
              </div>

              <div className="flex items-center justify-between gap-3 text-[#857676]">
                <span>جمع قیمت محصولات</span>
                <span>{formatPrice(totalPrice)}</span>
              </div>

              <div className="flex items-start justify-between gap-3 text-[#857676]">
                <span>هزینه ارسال</span>

                <span className="text-left text-xs leading-5">
                  {shippingSettings
                    ? freeShipping
                      ? "رایگان"
                      : formatPrice(shippingCost)
                    : shippingSettingsError
                      ? "هزینه ارسال در دسترس نیست"
                      : "در حال دریافت هزینه ارسال..."}
                </span>
              </div>
            </div>

            <div className="my-6 rounded-xl border border-[#E9DAD5] bg-[#FFFCFA] p-4">
              <label
                htmlFor="couponCode"
                className="mb-3 block text-sm font-semibold text-[#3B3030]"
              >
                کد تخفیف داری؟
              </label>

              <div className="flex gap-2">
                <input
                  id="couponCode"
                  type="text"
                  value={couponCode}
                  onChange={(e) => {
                    setCouponCode(e.target.value);
                    setCouponApplied(false);
                    setCouponDiscount(0);
                    setCouponMessage("");
                  }}
                  placeholder="کد تخفیف را وارد کن"
                  disabled={couponApplied}
                  className="min-w-0 flex-1 rounded-lg border border-[#E9DAD5] bg-white px-3 py-3 text-sm outline-none focus:border-[#C98F92]"
                />

                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  disabled={couponApplied}
                  className="shrink-0 rounded-lg bg-[#C98F92] px-4 py-3 text-sm text-white transition hover:bg-[#A9686C] disabled:opacity-60"
                >
                  اعمال
                </button>
              </div>

              {couponMessage && (
                <p
                  className={`mt-3 text-xs ${
                    couponApplied ? "text-green-600" : "text-red-500"
                  }`}
                >
                  {couponMessage}
                </p>
              )}

              {couponApplied && (
                <button
                  type="button"
                  onClick={() => {
                    setCouponApplied(false);
                    setCouponDiscount(0);
                    setCouponCode("");
                    setCouponMessage("");
                  }}
                  className="mt-2 text-xs text-[#A9686C]"
                >
                  حذف کد تخفیف
                </button>
              )}
            </div>

            {couponApplied && (
              <div className="flex items-center justify-between gap-3 text-sm text-green-600">
                <span>تخفیف کد خرید</span>
                <span>{formatPrice(couponDiscount)}</span>
              </div>
            )}

            <div className="my-5 border-t border-[#E9DAD5]" />

            <div className="flex items-start justify-between gap-3">
              <span className="font-semibold text-[#3B3030]">
                جمع فعلی سفارش
              </span>

              <span className="text-left text-base font-semibold text-[#A9686C]">
                {shippingSettings
                  ? formatPrice(finalTotal)
                  : shippingSettingsError
                    ? "نامشخص"
                    : "در حال محاسبه..."}
              </span>
            </div>

            <p className="mt-2 text-xs leading-5 text-[#857676]">
              هزینه ارسال و مبلغ نهایی هنگام ثبت سفارش مجدداً توسط سرور بررسی می‌شود.
            </p>

            <div className="mt-6 flex items-start gap-3 rounded-xl bg-[#FFF9F5] p-4">
              <FiShield
                className="mt-0.5 shrink-0 text-[#A9686C]"
                size={19}
              />

              <p className="text-xs leading-6 text-[#857676]">
                اطلاعاتت برای تکمیل فرایند سفارش و ارسال محصولات استفاده می‌شود.
              </p>
            </div>

            <Link
              to="/cart"
              className="mt-5 block text-center text-sm text-[#857676] transition hover:text-[#A9686C]"
            >
              بازگشت به سبد خرید
            </Link>
          </aside>
        </div>
      </div>
    </main>
  );
}

export default Checkout;
