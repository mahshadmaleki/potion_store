
import { FiMinus, FiPlus, FiShoppingBag } from "react-icons/fi";

import ColorSelector from "./ColorSelector";
import SizeSelector from "./SizeSelector";

function ProductInfo({
  product,
  variants = [],
  selectedColor,
  onColorChange,
  selectedSize,
  onSizeChange,
  variantStock = 0,
  quantity,
  onQuantityChange,
  onOpenSizeGuide,
  onAddToCart,
}) {
  const productName = product.productName || product.name || "محصول";

  const convertToNumber = (value) => {
    if (typeof value === "number") return value;

    return Number(
      String(value ?? "0")
        .replace(/[۰-۹]/g, (digit) =>
          "۰۱۲۳۴۵۶۷۸۹".indexOf(digit)
        )
        .replace(/[٠-٩]/g, (digit) =>
          "٠١٢٣٤٥٦٧٨٩".indexOf(digit)
        )
        .replace(/[٬,،]/g, "")
    );
  };

  const priceValue = convertToNumber(
    product.priceValue ?? product.price
  );

  const discountedPrice = convertToNumber(
    product.discounted_price
  );

  const hasDiscount =
    product.discounted_price !== null &&
    product.discounted_price !== undefined &&
    Number.isFinite(discountedPrice) &&
    Number.isFinite(priceValue) &&
    discountedPrice >= 0 &&
    discountedPrice < priceValue;

  const finalPrice = hasDiscount ? discountedPrice : priceValue;

  const formatPrice = (price) =>
    new Intl.NumberFormat("fa-IR").format(Math.round(price));

  const stock = Number(variantStock || 0);
  const isOutOfStock = stock <= 0;
  const maxQuantity = stock;
  const hasSelectedVariant = Boolean(selectedColor && selectedSize);

  return (
    <div dir="rtl" className="flex flex-col">
      <p className="mb-2 text-[10px] tracking-[0.2em] text-[#C98F92] sm:text-xs">
        POSHEN COLLECTION
      </p>

      <h1 className="text-xl font-bold leading-9 text-[#3B3030] sm:text-2xl">
        {productName}
      </h1>

      {/* قیمت محصول */}
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        {hasDiscount && (
          <span className="text-sm text-[#A99B9B] line-through">
            {formatPrice(priceValue)} تومان
          </span>
        )}

        <p
          className={`text-xl font-bold ${
            hasDiscount ? "text-[#C98F92]" : "text-[#3B3030]"
          }`}
        >
          {formatPrice(finalPrice)} تومان
        </p>

        {hasDiscount && (
          <span className="rounded-lg bg-[#F9E9E8] px-2.5 py-1 text-xs font-bold text-[#A9686C]">
            {product.discount_percent
              ? `${formatPrice(Number(product.discount_percent))}٪ تخفیف`
              : "تخفیف ویژه"}
          </span>
        )}
      </div>

      <div className="my-5 border-t border-[#E9DAD5]" />

      <ColorSelector
        variants={variants}
        selectedColor={selectedColor}
        onColorChange={onColorChange}
      />

      <div className="mt-6">
        <SizeSelector
          variants={variants}
          selectedColor={selectedColor}
          selectedSize={selectedSize}
          onSizeChange={onSizeChange}
          onOpenSizeGuide={onOpenSizeGuide}
        />
      </div>

      <div className="mt-6">
        <p className="mb-3 text-sm font-bold text-[#3B3030]">
          تعداد
        </p>

        <div className="flex w-fit items-center overflow-hidden rounded-xl border border-[#E9DAD5]">
          <button
            type="button"
            onClick={() =>
              onQuantityChange(Math.min(maxQuantity, quantity + 1))
            }
            disabled={isOutOfStock || quantity >= maxQuantity}
            aria-label="افزایش تعداد"
            className="flex h-10 w-10 items-center justify-center hover:bg-[#F9E9E8] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FiPlus />
          </button>

          <span className="flex h-10 w-12 items-center justify-center text-sm">
            {quantity}
          </span>

          <button
            type="button"
            onClick={() =>
              onQuantityChange(Math.max(1, quantity - 1))
            }
            disabled={quantity <= 1}
            aria-label="کاهش تعداد"
            className="flex h-10 w-10 items-center justify-center hover:bg-[#F9E9E8] disabled:opacity-40"
          >
            <FiMinus />
          </button>
        </div>

        <p className="mt-2 text-xs text-[#857676]">
          {!hasSelectedVariant
            ? "ابتدا رنگ و سایز را انتخاب کنید."
            : isOutOfStock
              ? "این ترکیب رنگ و سایز ناموجود است."
              : `موجودی این تنوع: ${stock.toLocaleString("fa-IR")} عدد`}
        </p>
      </div>

      <button
        type="button"
        onClick={onAddToCart}
        disabled={!hasSelectedVariant || isOutOfStock}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#C98F92] px-5 py-4 text-sm font-medium text-white transition hover:bg-[#A9686C] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-gray-300"
      >
        <FiShoppingBag className="h-5 w-5" />
        {isOutOfStock
          ? "ناموجود"
          : "افزودن به سبد خرید"}
      </button>
    </div>
  );
}

export default ProductInfo;
