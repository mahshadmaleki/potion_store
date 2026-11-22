function ColorSelector({
  variants = [],
  selectedColor,
  onColorChange,
}) {
  const availableColors = [
    ...new Set(
      variants
        .map((variant) => variant.color)
        .filter(Boolean)
    ),
  ];

  const colorHexes = {
    صورتی: "#D9A0A4",
    کرم: "#E8D9C9",
    زرشکی: "#7C424C",
    قهوه‌ای: "#413636",
  };

  if (availableColors.length === 0) {
    return (
      <p className="text-sm text-[#857676]">
        رنگی برای این محصول ثبت نشده است.
      </p>
    );
  }

  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <span className="text-sm font-bold text-[#3B3030]">
          رنگ:
        </span>

        <span className="text-sm text-[#857676]">
          {selectedColor || "انتخاب رنگ"}
        </span>
      </div>

      <div className="flex items-center gap-3">
        {availableColors.map((color) => (
          <button
            key={color}
            type="button"
            title={color}
            aria-label={`انتخاب رنگ ${color}`}
            aria-pressed={selectedColor === color}
            onClick={() => onColorChange(color)}
            className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition ${
              selectedColor === color
                ? "border-[#C98F92]"
                : "border-transparent"
            }`}
          >
            <span
              className="h-7 w-7 rounded-full border border-black/10"
              style={{
                backgroundColor: colorHexes[color] || "#D8D0CE",
              }}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

export default ColorSelector;