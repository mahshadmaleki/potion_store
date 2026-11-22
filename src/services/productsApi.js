
const API_URL = "http://localhost:5000/api";

export async function getProducts() {
  const response = await fetch(`${API_URL}/products`);

  if (!response.ok) {
    throw new Error("دریافت محصولات با خطا مواجه شد");
  }

  const data = await response.json();

  if (!data.success || !Array.isArray(data.products)) {
    throw new Error(
      data.message || "پاسخ دریافتی از سرور معتبر نیست"
    );
  }

  return data.products.map((product) => {
    const priceValue = Number(product.price);

    return {
      ...product,
      productName: product.name ?? "",
      priceValue: Number.isFinite(priceValue) ? priceValue : 0,
      price: Number.isFinite(priceValue)
        ? new Intl.NumberFormat("fa-IR").format(priceValue)
        : "۰",
      createdAt: product.created_at ?? product.createdAt ?? null,
      image: (() => {
  const image =
    (Array.isArray(product.images) ? product.images[0] : "") ||
    product.image ||
    "";

  if (!image) return "";

  return image.startsWith("http")
    ? image
    : `http://localhost:5000${image.startsWith("/") ? "" : "/"}${image}`;
})(),
      images: Array.isArray(product.images) ? product.images : [],
      soldCount: Number(product.sold_count ?? product.soldCount ?? 0),
    };
  });
}
