
function SizeSelector({
  variants = [],
  selectedColor,
  selectedSize,
  onSizeChange,
  onOpenSizeGuide,
}) {
  const availableSizes = [
    ...new Set(
      variants
        .filter((variant) => variant.color === selectedColor)
        .map((variant) => variant.size)
        .filter(Boolean)
    ),
  ];

  if (!selectedColor) {
    return (
      <p className="text-sm text-[#857676]">
        ابتدا رنگ محصول را انتخاب کنید.
      </p>
    );
  }

  if (availableSizes.length === 0) {
    return (
      <p className="text-sm text-[#857676]">
        برای این رنگ سایزی ثبت نشده است.
      </p>
    );
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-bold text-[#3B3030]">
          سایز:
        </span>

        <button
          type="button"
          onClick={onOpenSizeGuide}
          className="text-xs text-[#A8787B] underline"
        >
          راهنمای سایز
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {availableSizes.map((size) => {
          const variant = variants.find(
            (item) =>
              item.color === selectedColor &&
              item.size === size
          );

          const isAvailable = Number(variant?.stock ?? 0) > 0;

          return (
            <button
              key={size}
              type="button"
              disabled={!isAvailable}
              aria-pressed={selectedSize === size}
              onClick={() => onSizeChange(size)}
              className={`min-w-11 rounded-lg border px-4 py-2 text-sm transition ${
                selectedSize === size
                  ? "border-[#C98F92] bg-[#C98F92] text-white"
                  : "border-[#E5D8D8] text-[#3B3030]"
              } ${
                !isAvailable
                  ? "cursor-not-allowed opacity-40 line-through"
                  : "hover:border-[#C98F92]"
              }`}
            >
              {size}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default SizeSelector;
