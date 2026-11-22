
import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { FiSearch, FiX } from "react-icons/fi";

function Searchbox() {
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const searchRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const searchTerm = query.trim();

    if (!searchTerm) {
      setProducts([]);
      setLoading(false);
      setError(false);
      return;
    }

    let isCancelled = false;

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        setError(false);

        const response = await fetch(
          `http://localhost:5000/api/products?search=${encodeURIComponent(searchTerm)}&limit=6`
        );

        if (!response.ok) {
          throw new Error("خطا در دریافت محصولات");
        }

        const data = await response.json();

        if (!isCancelled) {
          setProducts(data.products || []);
        }
      } catch (err) {
        if (!isCancelled) {
          setProducts([]);
          setError(true);
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }, 300);

    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  function openProduct(product) {
    setQuery("");
    setProducts([]);
    setIsOpen(false);
    navigate(`/products/${product.id}`);
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (!query.trim()) return;

    navigate(
      `/products?search=${encodeURIComponent(query.trim())}`
    );

    setIsOpen(false);
  }

  return (
    <div ref={searchRef} className="relative w-full">
      <form
        onSubmit={handleSubmit}
        className="flex h-10 items-center gap-2 rounded-full border border-gray-300 bg-slate-50 px-3 transition-all duration-300 focus-within:border-[#C98F92] lg:hover:w-96 lg:focus-within:w-96 md:h-14 xl:h-10"
      >
        <button
          type="submit"
          aria-label="جستجو"
          className="shrink-0 text-gray-600"
        >
          <FiSearch
            size={18}
            className="md:h-7 md:w-7 xl:h-5 xl:w-5"
          />
        </button>

        <input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder="جستجوی محصول..."
          aria-label="جستجوی محصول"
          className="w-full bg-transparent text-right text-sm outline-none placeholder:text-gray-400 md:text-base xl:text-sm"
        />

        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setProducts([]);
              setIsOpen(false);
            }}
            aria-label="پاک کردن جستجو"
            className="shrink-0 text-gray-500"
          >
            <FiX size={18} />
          </button>
        )}
      </form>

      {isOpen && query.trim() && (
        <div
          dir="rtl"
          className="absolute left-0 right-0 top-full z-[100] mt-2 max-h-80 overflow-y-auto rounded-2xl border border-[#E9DAD5] bg-white p-2 shadow-xl"
        >
          {loading ? (
            <p className="px-3 py-4 text-center text-sm text-[#857676]">
              در حال جستجو...
            </p>
          ) : error ? (
            <p className="px-3 py-4 text-center text-sm text-red-500">
              دریافت محصولات با خطا مواجه شد.
            </p>
          ) : products.length > 0 ? (
            products.slice(0, 6).map((product) => (
              <button
                key={product.id}
                type="button"
                onClick={() => openProduct(product)}
                className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-right transition hover:bg-[#FFF9F5]"
              >
                <span className="text-sm text-[#3B3030]">
                  {product.name}
                </span>

                <span className="mr-3 shrink-0 text-xs text-[#A9686C]">
                  {Number(product.price).toLocaleString("fa-IR")} تومان
                </span>
              </button>
            ))
          ) : (
            <p className="px-3 py-4 text-center text-sm text-[#857676]">
              محصولی با این نام پیدا نشد.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default Searchbox;
