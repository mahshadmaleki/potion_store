import { FiX } from "react-icons/fi";

const sizeGuide = [
  ["S", "84–88", "66–70", "90–94"],
  ["M", "88–92", "70–74", "94–98"],
  ["L", "92–98", "74–80", "98–104"],
  ["XL", "98–104", "80–86", "104–110"],
];

function SizeGuideModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        dir="rtl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="size-guide-title"
        className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl sm:p-7"
        onClick={(event) => event.stopPropagation()}
      >
        {/* عنوان و دکمه بستن */}
        <div className="mb-5 flex items-center justify-between">
          <h2
            id="size-guide-title"
            className="text-lg font-bold text-[#3B3030]"
          >
            راهنمای انتخاب سایز
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="بستن راهنمای سایز"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F9E9E8] text-[#3B3030] transition hover:bg-[#E9DAD5]"
          >
            <FiX className="h-5 w-5" />
          </button>
        </div>

        {/* توضیحات */}
        <p className="mb-4 text-xs leading-6 text-[#857676]">
          اندازه‌ها بر حسب سانتی‌متر هستند. این جدول نمونه است؛
          قبل از انتشار، اندازه‌های واقعی محصولاتت را وارد کن.
        </p>

        {/* جدول سایزبندی */}
        <div className="overflow-x-auto rounded-xl border border-[#E9DAD5]">
          <table className="w-full min-w-[300px] text-center text-xs">
            <thead className="bg-[#F9E9E8] text-[#3B3030]">
              <tr>
                <th className="px-3 py-3 font-semibold">سایز</th>
                <th className="px-3 py-3 font-semibold">دور سینه</th>
                <th className="px-3 py-3 font-semibold">دور کمر</th>
                <th className="px-3 py-3 font-semibold">دور باسن</th>
              </tr>
            </thead>

            <tbody className="text-[#857676]">
              {sizeGuide.map((row) => (
                <tr
                  key={row[0]}
                  className="border-t border-[#E9DAD5]"
                >
                  {row.map((value, index) => (
                    <td
                      key={`${row[0]}-${index}`}
                      className="px-3 py-3"
                    >
                      {value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* یادآوری */}
        <p className="mt-4 text-xs leading-6 text-[#857676]">
          این اندازه‌ها صرفاً نمونه هستند و باید با جدول سایزبندی واقعی
          برندت جایگزین شوند.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-xl bg-[#C98F92] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#A9686C]"
        >
          متوجه شدم
        </button>
      </div>
    </div>
  );
}

export default SizeGuideModal;