
import { useEffect, useState } from "react";
import {
  FiHeart,
  FiChevronLeft,
  FiChevronRight,
} from "react-icons/fi";

const IMAGE_URL = "http://localhost:5000";

function getImageUrl(image) {
  if (typeof image !== "string" || !image.trim()) {
    return "";
  }

  const cleanImage = image.trim();

  if (/^https?:\/\//i.test(cleanImage)) {
    return cleanImage;
  }

  return `${IMAGE_URL}${cleanImage.startsWith("/") ? "" : "/"}${cleanImage}`;
}

function ProductGallery({ product, isFavorite, onToggleFavorite }) {
  const rawImages =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : product.image
        ? [product.image]
        : [];

  const images = rawImages
    .map(getImageUrl)
    .filter(Boolean)
    .slice(0, 3);

  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
  }, [product.id]);

  const currentIndex =
    activeIndex < images.length ? activeIndex : 0;

  const currentImage = images[currentIndex];

  const productName =
    product.productName || product.name || "محصول";

  function showPrevious() {
    if (images.length <= 1) return;

    setActiveIndex(
      (prev) => (prev - 1 + images.length) % images.length
    );
  }

  function showNext() {
    if (images.length <= 1) return;

    setActiveIndex((prev) => (prev + 1) % images.length);
  }

  return (
    <div className="relative mx-auto w-full max-w-[400px]">
      {/* تصویر محصول */}
      <div className="relative overflow-hidden rounded-2xl bg-[#F9E9E8]">
        {currentImage ? (
          <img
            key={currentImage}
            src={currentImage}
            alt={`${productName} - تصویر ${currentIndex + 1}`}
            loading="eager"
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
            className="aspect-[4/5] w-full object-cover"
          />
        ) : (
          <div className="flex aspect-[4/5] w-full items-center justify-center text-sm text-[#857676]">
            تصویر محصول موجود نیست
          </div>
        )}

        {/* فلش تصویر قبلی */}
        {images.length > 1 && (
          <button
            type="button"
            onClick={showPrevious}
            aria-label="تصویر قبلی"
            className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#3B3030] shadow-sm transition hover:bg-white"
          >
            <FiChevronRight className="h-5 w-5" />
          </button>
        )}

        {/* فلش تصویر بعدی */}
        {images.length > 1 && (
          <button
            type="button"
            onClick={showNext}
            aria-label="تصویر بعدی"
            className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#3B3030] shadow-sm transition hover:bg-white"
          >
            <FiChevronLeft className="h-5 w-5" />
          </button>
        )}

        {/* شماره تصاویر */}
        {images.length > 1 && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-white/90 px-3 py-1 text-xs text-[#3B3030]">
            {currentIndex + 1} / {images.length}
          </div>
        )}
      </div>

      {/* دکمه علاقه‌مندی */}
      <button
        type="button"
        onClick={onToggleFavorite}
        aria-label={
          isFavorite
            ? "حذف از علاقه‌مندی‌ها"
            : "افزودن به علاقه‌مندی‌ها"
        }
        aria-pressed={isFavorite}
        className="absolute left-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm transition hover:bg-[#FFF9F5]"
      >
        <FiHeart
          className={`h-5 w-5 ${
            isFavorite
              ? "fill-[#C98F92] text-[#C98F92]"
              : "text-[#3B3030]"
          }`}
        />
      </button>
    </div>
  );
}

export default ProductGallery;
