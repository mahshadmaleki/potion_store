
import { useEffect, useState, useContext } from "react";
import { Link, useParams } from "react-router-dom";
import { FiArrowRight } from "react-icons/fi";

import { CartContext } from "../context/CartContext";
import { getProducts } from "../services/productsApi";

import ProductGallery from "../components/product-details/ProductGallery";
import ProductInfo from "../components/product-details/ProductInfo";
import SizeGuideModal from "../components/product-details/SizeGuideModal";
import ProductDescription from "../components/product-details/ProductDescription";
import ProductSpecifications from "../components/product-details/ProductSpecifications";

function ProductDetails() {
  const { id } = useParams();
  const { addToCart } = useContext(CartContext);

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [isFavorite, setIsFavorite] = useState(false);
  const [showSizeGuide, setShowSizeGuide] = useState(false);

  const variants = Array.isArray(product?.variants)
    ? product.variants
    : [];

  const selectedVariant = variants.find(
    (variant) =>
      variant.color === selectedColor &&
      variant.size === selectedSize
  );

  const variantStock = Number(selectedVariant?.stock ?? 0);

  // دریافت اطلاعات محصول
  useEffect(() => {
    let isMounted = true;

    async function loadProduct() {
      try {
        setLoading(true);
        setError("");

        const products = await getProducts();

        const foundProduct = products.find(
          (item) => String(item.id) === String(id)
        );

        if (isMounted) {
          setProduct(foundProduct || null);

          const productVariants = Array.isArray(foundProduct?.variants)
            ? foundProduct.variants
            : [];

          const firstAvailableVariant = productVariants.find(
            (variant) => Number(variant.stock) > 0
          );

          const firstVariant =
            firstAvailableVariant || productVariants[0];

          setSelectedColor(firstVariant?.color || "");
          setSelectedSize(firstVariant?.size || "");
          setQuantity(1);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            "دریافت اطلاعات محصول ناموفق بود. اتصال بک‌اند را بررسی کن."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadProduct();

    return () => {
      isMounted = false;
    };
  }, [id]);

  // تغییر رنگ و انتخاب اولین سایز موجود همان رنگ
  function handleColorChange(color) {
    setSelectedColor(color);

    const colorVariants = variants.filter(
      (variant) => variant.color === color
    );

    const firstAvailableVariant = colorVariants.find(
      (variant) => Number(variant.stock) > 0
    );

    const firstVariant =
      firstAvailableVariant || colorVariants[0];

    setSelectedSize(firstVariant?.size || "");
    setQuantity(1);
  }

  // تغییر سایز
  function handleSizeChange(size) {
    setSelectedSize(size);
    setQuantity(1);
  }

  // افزودن محصول به سبد خرید
  function handleAddToCart() {
    if (!selectedColor) {
      alert("لطفاً رنگ محصول را انتخاب کن.");
      return;
    }

    if (!selectedSize) {
      alert("لطفاً سایز محصول را انتخاب کن.");
      return;
    }

    if (!product) return;

    if (!selectedVariant) {
      alert("این ترکیب رنگ و سایز برای محصول موجود نیست.");
      return;
    }

    if (variantStock <= 0) {
      alert("این ترکیب رنگ و سایز ناموجود است.");
      return;
    }

    if (quantity > variantStock) {
      alert(`حداکثر موجودی این تنوع ${variantStock} عدد است.`);
      return;
    }

    const originalPrice = Number(
      product.priceValue ??
        String(product.price ?? "0")
          .replace(/[۰-۹]/g, (digit) =>
            "۰۱۲۳۴۵۶۷۸۹".indexOf(digit)
          )
          .replace(/[٠-٩]/g, (digit) =>
            "٠١٢٣٤٥٦٧٨٩".indexOf(digit)
          )
          .replace(/[٬,،]/g, "")
    );

    const discountedPrice = Number(product.discounted_price);

    const hasDiscount =
      product.discounted_price !== null &&
      product.discounted_price !== undefined &&
      Number.isFinite(discountedPrice) &&
      discountedPrice >= 0 &&
      discountedPrice < originalPrice;

    addToCart(
      {
        ...product,
        price: hasDiscount ? discountedPrice : originalPrice,
        originalPrice,
        variantId: selectedVariant.id,
        stock: variantStock,
      },
      selectedSize,
      selectedColor,
      quantity
    );

    alert("محصول با موفقیت به سبد خرید اضافه شد.");
  }

  // وضعیت بارگذاری
  if (loading) {
    return (
      <section
        dir="rtl"
        className="px-4 py-20 text-center text-sm text-[#857676]"
      >
        در حال دریافت اطلاعات محصول...
      </section>
    );
  }

  // خطای دریافت اطلاعات
  if (error) {
    return (
      <section dir="rtl" className="px-4 py-16 text-center">
        <p className="mb-5 text-sm text-red-600">
          {error}
        </p>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mb-5 rounded-full bg-[#C98F92] px-5 py-2.5 text-sm text-white transition hover:bg-[#A9686C]"
        >
          تلاش دوباره
        </button>

        <div>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 text-sm text-[#C98F92]"
          >
            <FiArrowRight />
            بازگشت به فروشگاه
          </Link>
        </div>
      </section>
    );
  }

  // محصول پیدا نشد
  if (!product) {
    return (
      <section dir="rtl" className="px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-[#3B3030]">
          محصول پیدا نشد!
        </h1>

        <Link
          to="/products"
          className="mt-5 inline-flex items-center gap-2 text-sm text-[#C98F92]"
        >
          <FiArrowRight />
          بازگشت به فروشگاه
        </Link>
      </section>
    );
  }

  return (
    <section
      dir="rtl"
      className="w-full px-4 pb-8 pt-2 sm:px-6 sm:pt-4 md:px-10 lg:px-14 xl:px-20"
    >
      {/* مسیر صفحه */}
      <div className="mb-5 flex items-center gap-2 text-xs text-[#857676] sm:mb-7">
        <Link to="/" className="hover:text-[#C98F92]">
          خانه
        </Link>

        <span>/</span>

        <Link
          to="/products"
          className="hover:text-[#C98F92]"
        >
          فروشگاه
        </Link>

        <span>/</span>

        <span className="truncate text-[#3B3030]">
          {product.productName || product.name}
        </span>
      </div>

      {/* تصویر و اطلاعات خرید */}
      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2 md:gap-10 lg:gap-14">
        <ProductGallery
          product={product}
          isFavorite={isFavorite}
          onToggleFavorite={() =>
            setIsFavorite((prev) => !prev)
          }
        />

        <ProductInfo
          product={product}
          variants={variants}
          selectedColor={selectedColor}
          onColorChange={handleColorChange}
          selectedSize={selectedSize}
          onSizeChange={handleSizeChange}
          variantStock={variantStock}
          quantity={quantity}
          onQuantityChange={setQuantity}
          onOpenSizeGuide={() => setShowSizeGuide(true)}
          onAddToCart={handleAddToCart}
        />
      </div>

      {/* توضیحات و مشخصات محصول */}
      <div className="mt-12 border-t border-[#E9DAD5] pt-8 sm:mt-16 sm:pt-10">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-2 lg:gap-10">
          <div>
            <ProductDescription product={product} />
          </div>

          <div>
            <ProductSpecifications product={product} />
          </div>
        </div>
      </div>

      {/* راهنمای سایز */}
      <SizeGuideModal
        isOpen={showSizeGuide}
        onClose={() => setShowSizeGuide(false)}
      />
    </section>
  );
}

export default ProductDetails;
