
import { FiHeart, FiShoppingBag } from "react-icons/fi";
import { Link } from "react-router-dom";
import { useContext, useState } from "react";

import { CartContext } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";

const IMAGE_URL = "http://localhost:5000";

function ProductCard({ item }) {
  const { addToCart } = useContext(CartContext);
  const { toggleWishlist, isFavorite } = useWishlist();
  const [added, setAdded] = useState(false);

  const favorite = isFavorite(item.id);

  const productName = item.productName || item.name || "محصول بدون نام";

  const rawProductImage =
    item.image ||
    (Array.isArray(item.images) ? item.images[0] : "") ||
    "";

  const productImage = rawProductImage
    ? rawProductImage.startsWith("http")
      ? rawProductImage
      : `${IMAGE_URL}${rawProductImage.startsWith("/") ? "" : "/"}${rawProductImage}`
    : "";

  const originalPrice = Number(
    item.priceValue ??
      String(item.price ?? "0")
        .replace(/[۰-۹]/g, (digit) =>
          "۰۱۲۳۴۵۶۷۸۹".indexOf(digit)
        )
        .replace(/[٠-٩]/g, (digit) =>
          "٠١٢٣٤٥٦٧٨٩".indexOf(digit)
        )
        .replace(/[٬,،]/g, "")
  );

  const discountedPrice = Number(item.discounted_price);

  const hasDiscount =
    item.discounted_price !== null &&
    item.discounted_price !== undefined &&
    Number.isFinite(discountedPrice) &&
    discountedPrice >= 0 &&
    discountedPrice < originalPrice;

  const finalPrice = hasDiscount ? discountedPrice : originalPrice;

  const formatPrice = (price) =>
    new Intl.NumberFormat("fa-IR").format(Math.round(price));

  function handleAddToCart() {
    const defaultSize = "M";

    const defaultColor = {
      name: "صورتی",
      hex: "#C98F92",
    };

    addToCart(
      {
        ...item,
        price: finalPrice,
        originalPrice,
        productName,
        image: productImage,
      },
      defaultSize,
      defaultColor,
      1
    );

    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }

  function handleToggleWishlist() {
    toggleWishlist({
      ...item,
      productName,
      image: productImage,
    });
  }

  return (
    <div
      className="
        mx-auto w-full overflow-hidden
        transition-all duration-300 hover:-translate-y-1 hover:shadow-md
        lg:max-w-[210px] xl:max-w-[220px] 2xl:max-w-[230px]
      "
      style={{
        backgroundColor: "var(--site-background)",
        borderRadius: "var(--site-radius)",
        fontFamily: "var(--site-font), sans-serif",
      }}
    >
      <div className="relative">
        <Link
          to={`/products/${item.id}`}
          aria-label={`مشاهده ${productName}`}
          className="block"
        >
          {productImage ? (
            <img
              src={productImage}
              alt={productName}
              loading="lazy"
              className="h-44 w-full object-cover sm:h-48 md:h-56 lg:h-60 xl:h-64"
            />
          ) : (
            <div
              className="flex h-44 w-full items-center justify-center text-sm sm:h-48 md:h-56 lg:h-60 xl:h-64"
              style={{
                backgroundColor: "var(--site-secondary)",
                color: "var(--site-text)",
              }}
            >
              تصویر محصول موجود نیست
            </div>
          )}
        </Link>

        {/* نشان تخفیف */}
        {hasDiscount && (
          <span
            className="
              absolute right-2 top-2 rounded-lg
              px-2.5 py-1 text-xs font-bold text-white shadow-sm
              sm:right-3 sm:top-3
            "
            style={{ backgroundColor: "var(--site-accent)" }}
          >
            {item.discount_percent
              ? `${formatPrice(Number(item.discount_percent))}٪ تخفیف`
              : "تخفیف ویژه"}
          </span>
        )}

        {/* علاقه‌مندی‌ها */}
        <button
          type="button"
          aria-label={
            favorite
              ? "حذف از علاقه‌مندی‌ها"
              : "افزودن به علاقه‌مندی‌ها"
          }
          aria-pressed={favorite}
          onClick={handleToggleWishlist}
          className="
            absolute left-2 top-2 flex h-8 w-8 items-center justify-center
            rounded-full bg-white/90 shadow-sm
            transition-colors duration-300
            sm:left-3 sm:top-3 sm:h-9 sm:w-9
          "
          style={{
            color: favorite
              ? "var(--site-accent)"
              : "var(--site-primary)",
          }}
        >
          <FiHeart
            className="h-4 w-4 sm:h-[17px] sm:w-[17px]"
            fill={favorite ? "currentColor" : "none"}
          />
        </button>
      </div>

      <div className="flex flex-col gap-2 px-3 py-3 sm:px-4 sm:py-4">
        <Link
          to={`/products/${item.id}`}
          className="
            truncate text-xs font-medium
            transition-opacity duration-300 hover:opacity-70
            sm:text-sm
          "
          style={{ color: "var(--site-primary)" }}
        >
          {productName}
        </Link>

        {/* قیمت محصول */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {hasDiscount && (
            <span
              className="text-xs line-through"
              style={{ color: "var(--site-text)", opacity: 0.55 }}
            >
              {formatPrice(originalPrice)}
            </span>
          )}

          <span
            className="text-xs font-semibold sm:text-sm"
            style={{
              color: hasDiscount
                ? "var(--site-accent)"
                : "var(--site-text)",
            }}
          >
            {formatPrice(finalPrice)} تومان
          </span>
        </div>

        <button
          type="button"
          onClick={handleAddToCart}
          className="
            mt-1 flex w-full items-center justify-center gap-2
            px-2 py-2.5 text-[11px] font-medium text-white
            transition-all duration-300 hover:opacity-80
            active:scale-[0.98] sm:py-3 sm:text-xs
          "
          style={{
            backgroundColor: "var(--site-accent)",
            borderRadius: "var(--site-radius)",
          }}
        >
          <FiShoppingBag className="h-4 w-4" />

          <span>
            {added
              ? "به سبد خرید اضافه شد ✓"
              : "افزودن به سبد خرید"}
          </span>
        </button>
      </div>
    </div>
  );
}

export default ProductCard;
