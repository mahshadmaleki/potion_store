
import { useEffect, useState } from "react";
import {
  FiHome,
  FiGrid,
  FiHeart,
  FiShoppingBag,
  FiUser,
  FiX,
  FiChevronDown,
} from "react-icons/fi";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const API = "http://localhost:5000/api";

const mobileLogoSizes = {
  small: "max-h-7 max-w-[95px]",
  medium: "max-h-10 max-w-[135px]",
  large: "max-h-12 max-w-[165px]",
};

function MobileMenu({ isOpen, onClose, logo }) {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [menu, setMenu] = useState([]);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false);

  useEffect(() => {
    async function loadMenu() {
      try {
        const response = await fetch(`${API}/homepage/header-settings`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error("دریافت منو ناموفق بود");
        }

        setMenu(data.menu || []);
      } catch (error) {
        console.error("خطا در دریافت منوی موبایل:", error);
      }
    }

    loadMenu();
  }, []);

  const mainItems = menu.filter(
    (item) => item.menu_group === "main" && item.is_active
  );

  const productItems = menu.filter(
    (item) => item.menu_group === "products" && item.is_active
  );

  const categoryItems = menu.filter(
    (item) => item.menu_group === "categories" && item.is_active
  );

  const linkClass =
    "flex items-center gap-4 rounded-xl px-3 py-4 text-sm text-[#3B3030] transition hover:bg-[#FFF9F5] md:text-lg";

  const iconClass = "text-[#C98F92] md:h-8 md:w-8";

  function handleLinkClick() {
    onClose();
    setCategoriesOpen(false);
    setProductsOpen(false);
  }

  function goToAccount() {
    handleLinkClick();
    navigate(user ? "/account" : "/login");
  }

  function renderLink(item, child = false) {
    const isExternal = /^https?:\/\//i.test(item.link);
    const className = child
      ? "flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-[#857676] transition hover:bg-[#FFF9F5] hover:text-[#A9686C]"
      : linkClass;

    if (isExternal) {
      return (
        <a
          key={item.id}
          href={item.link}
          target="_blank"
          rel="noreferrer"
          onClick={handleLinkClick}
          className={className}
        >
          {item.label}
        </a>
      );
    }

    return (
      <Link
        key={item.id}
        to={item.link || "/"}
        onClick={handleLinkClick}
        className={className}
      >
        {item.label}
      </Link>
    );
  }

  function renderSubmenu(items) {
    return items.map((item) => {
      const children = (item.children || []).filter(
        (child) => child.is_active
      );

      return (
        <div key={item.id}>
          {children.length > 0 ? (
            <>
              <div className="px-3 py-2 text-sm font-medium text-[#3B3030]">
                {item.label}
              </div>
              <div className="mr-3 border-r border-[#E9DAD5] pr-3">
                {children.map((child) => renderLink(child, true))}
              </div>
            </>
          ) : (
            renderLink(item, true)
          )}
        </div>
      );
    });
  }

  return (
    <>
      <div
        onClick={onClose}
        className={`fixed inset-0 z-[60] bg-black/30 transition-opacity duration-300 ${
          isOpen ? "visible opacity-100" : "invisible opacity-0"
        }`}
      />

      <div
        dir="rtl"
        className={`fixed right-0 top-0 z-[70] h-full w-[280px] overflow-y-auto bg-white shadow-xl transition-transform duration-300 ease-out md:w-[400px] ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-[#E9DAD5] px-5 py-5">
          {logo?.logo_type === "image" && logo?.logo_image_url ? (
            <img
              src={
                logo.logo_image_url.startsWith("http")
                  ? logo.logo_image_url
                  : `http://localhost:5000${logo.logo_image_url}`
              }
              alt="Poshen"
              className={`w-auto object-contain ${
  mobileLogoSizes[logo?.logo_size] || mobileLogoSizes.medium
}`}
            />
          ) : (
            <h2 className="font-serif text-xl font-semibold text-[#3B3030] md:text-2xl">
              {logo?.logo_text || "poshen"}
            </h2>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="بستن منو"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FFF9F5]"
          >
            <FiX size={18} className="md:h-7 md:w-7" />
          </button>
        </div>

        <nav className="flex flex-col gap-1 px-4 py-5">
          {mainItems.map((item) => (
            <div key={item.id}>
              {renderLink(item)}
            </div>
          ))}

          {productItems.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setProductsOpen((prev) => !prev)}
                aria-expanded={productsOpen}
                className={`${linkClass} w-full justify-between text-right`}
              >
                <span className="flex items-center gap-4">
                  <FiShoppingBag size={19} className={iconClass} />
                  محصولات
                </span>

                <FiChevronDown
                  size={18}
                  className={`text-[#C98F92] transition-transform ${
                    productsOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <div
                className={`grid transition-[grid-template-rows,opacity] duration-300 ${
                  productsOpen
                    ? "grid-rows-[1fr] opacity-100"
                    : "grid-rows-[0fr] opacity-0"
                }`}
              >
                <div className="overflow-hidden">
                  <div className="mr-5 border-r border-[#E9DAD5] py-1 pr-3">
                    {productItems.map((item) => renderLink(item, true))}
                  </div>
                </div>
              </div>
            </>
          )}

          {categoryItems.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setCategoriesOpen((prev) => !prev)}
                aria-expanded={categoriesOpen}
                className={`${linkClass} w-full justify-between text-right`}
              >
                <span className="flex items-center gap-4">
                  <FiGrid size={19} className={iconClass} />
                  دسته‌بندی‌ها
                </span>

                <FiChevronDown
                  size={18}
                  className={`text-[#C98F92] transition-transform ${
                    categoriesOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <div
                className={`grid transition-[grid-template-rows,opacity] duration-300 ${
                  categoriesOpen
                    ? "grid-rows-[1fr] opacity-100"
                    : "grid-rows-[0fr] opacity-0"
                }`}
              >
                <div className="overflow-hidden">
                  <div className="mr-5 flex flex-col gap-1 border-r border-[#E9DAD5] py-1 pr-3">
                    {renderSubmenu(categoryItems)}
                  </div>
                </div>
              </div>
            </>
          )}

          <Link
            to="/wishlist"
            onClick={handleLinkClick}
            className={linkClass}
          >
            <FiHeart size={19} className={iconClass} />
            علاقه‌مندی‌ها
          </Link>

          <button
            type="button"
            onClick={goToAccount}
            className={`${linkClass} w-full text-right`}
          >
            <FiUser size={19} className={iconClass} />
            {user ? "حساب من" : "ورود / حساب کاربری"}
          </button>
        </nav>
      </div>
    </>
  );
}

export default MobileMenu;
