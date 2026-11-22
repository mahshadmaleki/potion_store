function ProductDescription({ product }) {
  const productName = product.productName || product.name || "پوشاک زنانه";

  const description =
    product.description ||
    `محصول ${productName} از مجموعه پوشاک زنانه Poshen، برای ایجاد حس راحتی و آرامش در لحظه‌های استراحت طراحی شده است. برای اطلاعات دقیق‌تر درباره جنس پارچه و ویژگی‌های این محصول، مشخصات آن را بررسی کن.`;

  return (
    <section dir="rtl">
      <h2 className="mb-4 text-base font-bold text-[#3B3030] sm:text-lg">
        توضیحات محصول
      </h2>

      <p className="whitespace-pre-line text-sm leading-8 text-[#857676]">
        {description}
      </p>
    </section>
  );
}

export default ProductDescription;