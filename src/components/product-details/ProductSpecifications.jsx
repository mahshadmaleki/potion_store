function ProductSpecifications({ product }) {
  const categoryName = {
    sleepwear: "لباس خواب",
    loungewear: "ست راحتی",
    robe: "روبدوشامبر",
  };

  const specifications = [
    [
      "نوع محصول",
      categoryName[product.category] || "پوشاک زنانه",
    ],
    [
      "جنس پارچه",
      product.material || "در اطلاعات محصول ثبت نشده",
    ],
    [
      "مدل",
      product.model || "راحت و روزمره",
    ],
    [
      "مناسب برای",
      product.occasion || "استراحت و استفاده در منزل",
    ],
    [
      "نحوه شست‌وشو",
      product.washing || "طبق دستور شست‌وشوی لباس",
    ],
    [
      "موجودی",
      product.stock !== undefined && product.stock !== null
        ? `${Number(product.stock).toLocaleString("fa-IR")} عدد`
        : "نامشخص",
    ],
  ];

  return (
    <section dir="rtl">
      <h2 className="mb-4 text-base font-bold text-[#3B3030] sm:text-lg">
        مشخصات محصول
      </h2>

      <div className="overflow-hidden rounded-xl border border-[#E9DAD5]">
        {specifications.map(([label, value], index) => (
          <div
            key={label}
            className={`grid grid-cols-2 text-sm ${
              index !== specifications.length - 1
                ? "border-b border-[#E9DAD5]"
                : ""
            }`}
          >
            <div className="bg-[#F9E9E8]/60 px-3 py-3.5 text-[#857676] sm:px-5">
              {label}
            </div>

            <div className="break-words px-3 py-3.5 text-[#3B3030] sm:px-5">
              {value}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default ProductSpecifications;