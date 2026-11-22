import { useEffect, useState } from "react";
import {
  FiSave,
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiX,
  FiCheck,
  FiHelpCircle,
  FiMessageCircle,
  FiShoppingBag,
  FiTruck,
  FiHeart,
  FiCreditCard,
  FiPhone,
  FiChevronDown,
  FiChevronUp,
} from "react-icons/fi";

const API = "http://localhost:5000";

const iconOptions = [
  { value: "message-circle", label: "گفت‌وگو", Icon: FiMessageCircle },
  { value: "shopping-bag", label: "خرید", Icon: FiShoppingBag },
  { value: "truck", label: "ارسال", Icon: FiTruck },
  { value: "heart", label: "محصولات", Icon: FiHeart },
  { value: "credit-card", label: "پرداخت", Icon: FiCreditCard },
  { value: "help-circle", label: "سؤال", Icon: FiHelpCircle },
  { value: "phone", label: "تلفن", Icon: FiPhone },
];

const emptyPage = {
  welcome_text: "",
  title: "",
  description: "",
  support_label: "",
  support_title: "",
  search_placeholder: "",
  footer_title: "",
  footer_description: "",
  footer_button_text: "",
};

const emptyQuestion = {
  id: null,
  category_id: "",
  question: "",
  answer: "",
  sort_order: 0,
  is_active: true,
};

const emptyCategory = {
  id: null,
  title: "",
  icon: "message-circle",
  sort_order: 0,
  is_active: true,
};

export default function AdminFAQ() {
  const [page, setPage] = useState(emptyPage);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("page");
  const [expandedCategory, setExpandedCategory] = useState(null);
  const [questionModal, setQuestionModal] = useState(false);
  const [categoryModal, setCategoryModal] = useState(false);
  const [questionForm, setQuestionForm] = useState(emptyQuestion);
  const [categoryForm, setCategoryForm] = useState(emptyCategory);

  const token = localStorage.getItem("adminToken");

  const authHeaders = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API}/api/faq`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "دریافت اطلاعات ناموفق بود");
      }

      setPage({ ...emptyPage, ...(data.page || {}) });
      setCategories(data.categories || []);
    } catch (err) {
      setError(err.message || "خطا در دریافت اطلاعات");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const savePage = async () => {
    try {
      setSaving(true);
      setMessage("");
      setError("");

      const response = await fetch(`${API}/api/admin/faq`, {
        method: "PUT",
        headers: authHeaders,
        body: JSON.stringify(page),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "ذخیره اطلاعات ناموفق بود");
      }

      setPage({ ...emptyPage, ...(data.page || page) });
      setMessage("اطلاعات صفحه با موفقیت ذخیره شد.");
    } catch (err) {
      setError(err.message || "خطا در ذخیره اطلاعات");
    } finally {
      setSaving(false);
    }
  };

  const saveCategory = async () => {
    try {
      if (!categoryForm.title.trim()) {
        setError("عنوان دسته‌بندی را وارد کن.");
        return;
      }

      setSaving(true);
      setError("");
      setMessage("");

      const isEdit = Boolean(categoryForm.id);
      const response = await fetch(
        isEdit
          ? `${API}/api/admin/faq/categories/${categoryForm.id}`
          : `${API}/api/admin/faq/categories`,
        {
          method: isEdit ? "PUT" : "POST",
          headers: authHeaders,
          body: JSON.stringify(categoryForm),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "ذخیره دسته‌بندی ناموفق بود");
      }

      setCategoryModal(false);
      setCategoryForm(emptyCategory);
      await loadData();
      setMessage("دسته‌بندی با موفقیت ذخیره شد.");
    } catch (err) {
      setError(err.message || "خطا در ذخیره دسته‌بندی");
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async (id) => {
    if (!window.confirm("با حذف این دسته‌بندی، تمام سؤال‌های آن هم حذف می‌شوند. ادامه می‌دهی؟")) {
      return;
    }

    try {
      setError("");
      const response = await fetch(
        `${API}/api/admin/faq/categories/${id}`,
        {
          method: "DELETE",
          headers: authHeaders,
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "حذف دسته‌بندی ناموفق بود");
      }

      await loadData();
      setMessage("دسته‌بندی حذف شد.");
    } catch (err) {
      setError(err.message || "خطا در حذف دسته‌بندی");
    }
  };

  const saveQuestion = async () => {
    try {
      if (
        !questionForm.category_id ||
        !questionForm.question.trim() ||
        !questionForm.answer.trim()
      ) {
        setError("دسته‌بندی، متن سؤال و پاسخ را وارد کن.");
        return;
      }

      setSaving(true);
      setError("");
      setMessage("");

      const isEdit = Boolean(questionForm.id);
      const response = await fetch(
        isEdit
          ? `${API}/api/admin/faq/questions/${questionForm.id}`
          : `${API}/api/admin/faq/questions`,
        {
          method: isEdit ? "PUT" : "POST",
          headers: authHeaders,
          body: JSON.stringify(questionForm),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "ذخیره سؤال ناموفق بود");
      }

      setQuestionModal(false);
      setQuestionForm(emptyQuestion);
      await loadData();
      setMessage("سؤال با موفقیت ذخیره شد.");
    } catch (err) {
      setError(err.message || "خطا در ذخیره سؤال");
    } finally {
      setSaving(false);
    }
  };

  const deleteQuestion = async (id) => {
    if (!window.confirm("از حذف این سؤال مطمئنی؟")) return;

    try {
      setError("");
      const response = await fetch(
        `${API}/api/admin/faq/questions/${id}`,
        {
          method: "DELETE",
          headers: authHeaders,
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "حذف سؤال ناموفق بود");
      }

      await loadData();
      setMessage("سؤال حذف شد.");
    } catch (err) {
      setError(err.message || "خطا در حذف سؤال");
    }
  };

  const toggleQuestion = async (question) => {
    try {
      setError("");

      const response = await fetch(
        `${API}/api/admin/faq/questions/${question.id}`,
        {
          method: "PUT",
          headers: authHeaders,
          body: JSON.stringify({
            category_id: question.category_id,
            question: question.question,
            answer: question.answer,
            sort_order: question.sort_order,
            is_active: !question.is_active,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "تغییر وضعیت سؤال ناموفق بود");
      }

      await loadData();
    } catch (err) {
      setError(err.message || "خطا در تغییر وضعیت سؤال");
    }
  };

  const openAddQuestion = (categoryId) => {
    setQuestionForm({
      ...emptyQuestion,
      category_id: String(categoryId),
    });
    setQuestionModal(true);
  };

  const openEditQuestion = (question, categoryId) => {
    setQuestionForm({
      ...question,
      category_id: String(categoryId),
    });
    setQuestionModal(true);
  };

  const openEditCategory = (category) => {
    setCategoryForm({ ...category });
    setCategoryModal(true);
  };

  const inputClass =
    "w-full rounded-xl border border-[#eadde0] bg-white px-4 py-3 text-sm text-[#514047] outline-none transition focus:border-[#bd899b] focus:ring-2 focus:ring-[#bd899b]/10";

  const labelClass = "mb-2 block text-sm font-medium text-[#66545b]";

  const pageFields = [
    ["welcome_text", "متن بالای عنوان"],
    ["title", "عنوان صفحه"],
    ["description", "توضیحات صفحه"],
    ["support_label", "برچسب بخش سؤالات"],
    ["support_title", "عنوان بخش سؤالات"],
    ["search_placeholder", "متن داخل کادر جست‌وجو"],
    ["footer_title", "عنوان بخش پایانی"],
    ["footer_description", "توضیحات بخش پایانی"],
    ["footer_button_text", "متن دکمه تماس با ما"],
  ];

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center text-[#8e7580]">
        در حال دریافت اطلاعات...
      </div>
    );
  }

  return (
    <div dir="rtl" className="space-y-6 text-[#514047]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#59434d]">
            مدیریت سؤالات متداول
          </h1>
          <p className="mt-2 text-sm text-[#9b858e]">
            متن صفحه، دسته‌بندی‌ها و سؤال‌های پرتکرار را مدیریت کن.
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {message}
        </div>
      )}

      <div className="flex flex-wrap gap-2 rounded-2xl border border-[#f0e5e8] bg-white p-2">
        <button
          onClick={() => setActiveTab("page")}
          className={`rounded-xl px-5 py-3 text-sm transition ${
            activeTab === "page"
              ? "bg-[#ead5dc] font-semibold text-[#694c59]"
              : "text-[#8e7580] hover:bg-[#faf5f6]"
          }`}
        >
          متن‌های صفحه
        </button>

        <button
          onClick={() => setActiveTab("categories")}
          className={`rounded-xl px-5 py-3 text-sm transition ${
            activeTab === "categories"
              ? "bg-[#ead5dc] font-semibold text-[#694c59]"
              : "text-[#8e7580] hover:bg-[#faf5f6]"
          }`}
        >
          دسته‌بندی‌ها و سؤال‌ها
        </button>
      </div>

      {activeTab === "page" && (
        <div className="rounded-2xl border border-[#f0e5e8] bg-white p-5 md:p-7">
          <h2 className="mb-6 text-base font-bold">ویرایش متن‌های صفحه</h2>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {pageFields.map(([key, label]) => (
              <div key={key}>
                <label className={labelClass}>{label}</label>

                {[
                  "description",
                  "footer_description",
                ].includes(key) ? (
                  <textarea
                    rows={4}
                    className={inputClass}
                    value={page[key] || ""}
                    onChange={(e) =>
                      setPage({ ...page, [key]: e.target.value })
                    }
                  />
                ) : (
                  <input
                    className={inputClass}
                    value={page[key] || ""}
                    onChange={(e) =>
                      setPage({ ...page, [key]: e.target.value })
                    }
                  />
                )}
              </div>
            ))}
          </div>

          <button
            onClick={savePage}
            disabled={saving}
            className="mt-7 flex items-center gap-2 rounded-xl bg-[#a9788b] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#94677a] disabled:opacity-50"
          >
            <FiSave />
            {saving ? "در حال ذخیره..." : "ذخیره تغییرات"}
          </button>
        </div>
      )}

      {activeTab === "categories" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => {
                setCategoryForm(emptyCategory);
                setCategoryModal(true);
              }}
              className="flex items-center gap-2 rounded-xl bg-[#a9788b] px-5 py-3 text-sm text-white transition hover:bg-[#94677a]"
            >
              <FiPlus />
              افزودن دسته‌بندی
            </button>
          </div>

          {categories.map((category) => {
            const Icon =
              iconOptions.find((item) => item.value === category.icon)?.Icon ||
              FiHelpCircle;

            const isExpanded = expandedCategory === category.id;

            return (
              <div
                key={category.id}
                className="overflow-hidden rounded-2xl border border-[#f0e5e8] bg-white"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 md:p-5">
                  <button
                    onClick={() =>
                      setExpandedCategory(
                        isExpanded ? null : category.id
                      )
                    }
                    className="flex min-w-0 flex-1 items-center gap-3 text-right"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f8edf1] text-[#a9788b]">
                      <Icon size={20} />
                    </span>

                    <span className="min-w-0">
                      <span className="block font-semibold">
                        {category.title}
                      </span>
                      <span className="mt-1 block text-xs text-[#a18d95]">
                        {category.questions?.length || 0} سؤال
                      </span>
                    </span>

                    {isExpanded ? (
                      <FiChevronUp className="mr-auto shrink-0" />
                    ) : (
                      <FiChevronDown className="mr-auto shrink-0" />
                    )}
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEditCategory(category)}
                      title="ویرایش دسته‌بندی"
                      className="rounded-lg bg-[#f8edf1] p-2.5 text-[#9d7183] hover:bg-[#f0dfe5]"
                    >
                      <FiEdit2 />
                    </button>

                    <button
                      onClick={() => deleteCategory(category.id)}
                      title="حذف دسته‌بندی"
                      className="rounded-lg bg-red-50 p-2.5 text-red-500 hover:bg-red-100"
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-[#f3e9ec] bg-[#fdfafb] p-4 md:p-5">
                    <div className="mb-4 flex justify-end">
                      <button
                        onClick={() => openAddQuestion(category.id)}
                        className="flex items-center gap-2 rounded-xl border border-[#e7ccd6] bg-white px-4 py-2.5 text-sm text-[#936b7b] hover:bg-[#faf1f4]"
                      >
                        <FiPlus />
                        افزودن سؤال
                      </button>
                    </div>

                    <div className="space-y-3">
                      {(category.questions || []).map((question) => (
                        <div
                          key={question.id}
                          className="rounded-xl border border-[#f0e5e8] bg-white p-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <p className="font-medium">
                                {question.question}
                              </p>
                              <p className="mt-2 whitespace-pre-line text-sm leading-7 text-[#927e86]">
                                {question.answer}
                              </p>

                              <span
                                className={`mt-3 inline-block rounded-full px-3 py-1 text-xs ${
                                  question.is_active
                                    ? "bg-green-50 text-green-700"
                                    : "bg-gray-100 text-gray-500"
                                }`}
                              >
                                {question.is_active ? "فعال" : "غیرفعال"}
                              </span>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                              <button
                                onClick={() =>
                                  toggleQuestion({
                                    ...question,
                                    category_id: category.id,
                                  })
                                }
                                title={
                                  question.is_active
                                    ? "غیرفعال کردن"
                                    : "فعال کردن"
                                }
                                className="rounded-lg bg-[#f8edf1] p-2.5 text-[#9d7183]"
                              >
                                {question.is_active ? (
                                  <FiX />
                                ) : (
                                  <FiCheck />
                                )}
                              </button>

                              <button
                                onClick={() =>
                                  openEditQuestion(question, category.id)
                                }
                                title="ویرایش سؤال"
                                className="rounded-lg bg-[#f8edf1] p-2.5 text-[#9d7183]"
                              >
                                <FiEdit2 />
                              </button>

                              <button
                                onClick={() => deleteQuestion(question.id)}
                                title="حذف سؤال"
                                className="rounded-lg bg-red-50 p-2.5 text-red-500"
                              >
                                <FiTrash2 />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}

                      {(!category.questions ||
                        category.questions.length === 0) && (
                        <p className="py-6 text-center text-sm text-[#a18d95]">
                          هنوز سؤالی در این دسته‌بندی ثبت نشده است.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {categoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="font-bold">
                {categoryForm.id
                  ? "ویرایش دسته‌بندی"
                  : "افزودن دسته‌بندی"}
              </h3>

              <button
                onClick={() => setCategoryModal(false)}
                className="rounded-lg p-2 text-[#927e86] hover:bg-[#faf1f4]"
              >
                <FiX />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className={labelClass}>عنوان دسته‌بندی</label>
                <input
                  className={inputClass}
                  value={categoryForm.title}
                  onChange={(e) =>
                    setCategoryForm({
                      ...categoryForm,
                      title: e.target.value,
                    })
                  }
                  placeholder="مثلاً ثبت سفارش"
                />
              </div>

              <div>
                <label className={labelClass}>آیکون</label>
                <select
                  className={inputClass}
                  value={categoryForm.icon}
                  onChange={(e) =>
                    setCategoryForm({
                      ...categoryForm,
                      icon: e.target.value,
                    })
                  }
                >
                  {iconOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass}>ترتیب نمایش</label>
                <input
                  type="number"
                  className={inputClass}
                  value={categoryForm.sort_order}
                  onChange={(e) =>
                    setCategoryForm({
                      ...categoryForm,
                      sort_order: Number(e.target.value),
                    })
                  }
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setCategoryModal(false)}
                className="rounded-xl border border-[#eadde0] px-5 py-3 text-sm"
              >
                انصراف
              </button>

              <button
                onClick={saveCategory}
                disabled={saving}
                className="rounded-xl bg-[#a9788b] px-5 py-3 text-sm text-white disabled:opacity-50"
              >
                {saving ? "در حال ذخیره..." : "ذخیره"}
              </button>
            </div>
          </div>
        </div>
      )}

      {questionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-auto w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="font-bold">
                {questionForm.id ? "ویرایش سؤال" : "افزودن سؤال"}
              </h3>

              <button
                onClick={() => setQuestionModal(false)}
                className="rounded-lg p-2 text-[#927e86] hover:bg-[#faf1f4]"
              >
                <FiX />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className={labelClass}>دسته‌بندی</label>
                <select
                  className={inputClass}
                  value={questionForm.category_id}
                  onChange={(e) =>
                    setQuestionForm({
                      ...questionForm,
                      category_id: e.target.value,
                    })
                  }
                >
                  <option value="">انتخاب دسته‌بندی</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass}>متن سؤال</label>
                <input
                  className={inputClass}
                  value={questionForm.question}
                  onChange={(e) =>
                    setQuestionForm({
                      ...questionForm,
                      question: e.target.value,
                    })
                  }
                  placeholder="متن سؤال را بنویس..."
                />
              </div>

              <div>
                <label className={labelClass}>پاسخ سؤال</label>
                <textarea
                  rows={5}
                  className={inputClass}
                  value={questionForm.answer}
                  onChange={(e) =>
                    setQuestionForm({
                      ...questionForm,
                      answer: e.target.value,
                    })
                  }
                  placeholder="پاسخ سؤال را بنویس..."
                />
              </div>

              <div>
                <label className={labelClass}>ترتیب نمایش</label>
                <input
                  type="number"
                  className={inputClass}
                  value={questionForm.sort_order}
                  onChange={(e) =>
                    setQuestionForm({
                      ...questionForm,
                      sort_order: Number(e.target.value),
                    })
                  }
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setQuestionModal(false)}
                className="rounded-xl border border-[#eadde0] px-5 py-3 text-sm"
              >
                انصراف
              </button>

              <button
                onClick={saveQuestion}
                disabled={saving}
                className="rounded-xl bg-[#a9788b] px-5 py-3 text-sm text-white disabled:opacity-50"
              >
                {saving ? "در حال ذخیره..." : "ذخیره"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}