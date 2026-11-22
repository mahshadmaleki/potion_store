
import { createContext, useState, useEffect } from "react";

export const CartContext = createContext();

// دریافت نام رنگ
function getColorName(color) {
  if (typeof color === "string") return color;
  return color?.name || "بدون رنگ";
}

// تبدیل قیمت فارسی یا انگلیسی به عدد
function parsePrice(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  if (value === null || value === undefined || value === "") return 0;

  const normalized = String(value)
    .replace(/[۰-۹]/g, (digit) =>
      String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit))
    )
    .replace(/[٠-٩]/g, (digit) =>
      String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))
    )
    .replace(/[^\d.]/g, "");

  const result = Number(normalized);

  return Number.isFinite(result) ? result : 0;
}

// اصلاح و یکسان‌سازی اطلاعات محصول در سبد خرید
function normalizeCartItem(item) {
  const originalPrice = parsePrice(
    item.originalPrice ?? item.priceValue ?? item.price
  );

  const discountedPrice = parsePrice(item.discounted_price);
  const currentPrice = parsePrice(item.price);

  const hasDiscount =
    discountedPrice > 0 &&
    originalPrice > 0 &&
    discountedPrice < originalPrice;

  const finalPrice = hasDiscount
    ? discountedPrice
    : currentPrice || originalPrice;

  return {
    ...item,
    productName: item.productName || item.name || "محصول",

    selectedColor:
      typeof item.selectedColor === "object" &&
      item.selectedColor !== null
        ? item.selectedColor
        : { name: getColorName(item.selectedColor) },

    selectedSize: item.selectedSize || "انتخاب نشده",

    price: finalPrice,
    priceValue: finalPrice,
    originalPrice,

    quantity:
      Number.isFinite(Number(item.quantity)) &&
      Number(item.quantity) > 0
        ? Number(item.quantity)
        : 1,
  };
}

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState(() => {
    try {
      const savedCart = localStorage.getItem("poshen-cart");

      if (!savedCart) return [];

      const parsedCart = JSON.parse(savedCart);

      if (!Array.isArray(parsedCart)) return [];

      return parsedCart.map(normalizeCartItem);
    } catch (error) {
      console.error("خطا در خواندن سبد خرید:", error);
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("poshen-cart", JSON.stringify(cartItems));
  }, [cartItems]);

  // افزودن محصول به سبد خرید
  function addToCart(product, selectedSize, selectedColor, quantity) {
    const newItem = normalizeCartItem({
      ...product,
      selectedSize,
      selectedColor,
      quantity,
    });

    setCartItems((prevItems) => {
      const existingItem = prevItems.find(
        (cartItem) => cartItem.variantId === product.variantId
      );

      if (existingItem) {
        return prevItems.map((item) =>
          item.variantId === product.variantId
            ? {
                ...newItem,
                quantity: item.quantity + quantity,
              }
            : item
        );
      }

      return [...prevItems, newItem];
    });
  }

  // حذف محصول
  function removeFromCart(variantId) {
    setCartItems((prevItems) =>
      prevItems.filter((item) => item.variantId !== variantId)
    );
  }

  // تغییر تعداد محصول
  function updateQuantity(variantId, newQuantity) {
    if (newQuantity < 1) return;

    setCartItems((prevItems) =>
      prevItems.map((item) =>
        item.variantId === variantId
          ? { ...item, quantity: newQuantity }
          : item
      )
    );
  }

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        removeFromCart,
        updateQuantity,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
