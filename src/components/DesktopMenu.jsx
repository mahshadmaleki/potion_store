
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiChevronDown } from "react-icons/fi";

const API = "http://localhost:5000/api";

function DesktopMenu() {
  const [menu, setMenu] = useState([]);
  const [openMenu, setOpenMenu] = useState(null);
  const [openCategory, setOpenCategory] = useState(null);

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
        console.error("خطا در دریافت منو:", error);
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
    "block py-3 text-sm transition-colors hover:opacity-70";

  const triggerClass =
    "flex items-center gap-1 whitespace-nowrap text-sm font-medium transition-colors hover:opacity-70";

  const textStyle = {
    color: "var(--site-primary)",
  };

  function renderLink(item, onClick) {
    const isExternal = /^https?:\/\//i.test(item.link);

    if (isExternal) {
      return (
        <a
          key={item.id}
          href={item.link}
          target="_blank"
          rel="noreferrer"
          className={linkClass}
          style={textStyle}
          onClick={onClick}
        >
          {item.label}
        </a>
      );
    }

    return (
      <Link
        key={item.id}
        to={item.link || "/"}
        className={linkClass}
        style={textStyle}
        onClick={onClick}
      >
        {item.label}
      </Link>
    );
  }

  function renderDropdown(menuKey, title, items) {
    if (openMenu !== menuKey) return null;

    return (
      <div
        dir="rtl"
        className="fixed inset-0 top-[calc(var(--header-height,120px))] z-[70] h-[80vh] overflow-y-auto border border-t-0 px-6 py-8 shadow-lg md:inset-x-8 md:px-12 lg:inset-x-12 lg:px-16"
        style={{
          backgroundColor: "var(--site-background)",
          borderColor: "var(--site-secondary)",
          borderRadius: "0 0 var(--site-radius) var(--site-radius)",
        }}
        onMouseEnter={() => setOpenMenu(menuKey)}
        onMouseLeave={() => {
          setOpenMenu(null);
          setOpenCategory(null);
        }}
      >
        <div className="mx-auto w-full max-w-screen-2xl">
          <h2
            className="mb-5 border-b pb-4 text-lg font-bold"
            style={{
              color: "var(--site-primary)",
              borderColor: "var(--site-secondary)",
            }}
          >
            {title}
          </h2>

          {items.map((item) => {
            const children = (item.children || []).filter(
              (child) => child.is_active
            );

            if (children.length === 0) {
              return renderLink(item, () => setOpenMenu(null));
            }

            const isOpen = openCategory === item.id;

            return (
              <div key={item.id}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-start gap-2 py-3 text-right text-sm font-medium transition-colors hover:opacity-70"
                  style={textStyle}
                  onClick={() =>
                    setOpenCategory(isOpen ? null : item.id)
                  }
                >
                  <span>{item.label}</span>

                  <FiChevronDown
                    className={`h-4 w-4 shrink-0 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="mb-3 mr-4 pr-5">
                    {children.map((child) =>
                      renderLink(child, () => {
                        setOpenMenu(null);
                        setOpenCategory(null);
                      })
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <nav
      dir="rtl"
      aria-label="منوی اصلی"
      className="hidden items-center justify-center gap-10 lg:flex xl:gap-14"
    >
      {mainItems
        .filter((item) => item.link === "/")
        .map((item) => (
          <Link
            key={item.id}
            to={item.link}
            className={triggerClass}
            style={textStyle}
            onClick={() => setOpenMenu(null)}
          >
            {item.label}
          </Link>
        ))}

      {productItems.length > 0 && (
        <div
          className="py-3"
          onMouseEnter={() => setOpenMenu("products")}
        >
          <button
            type="button"
            className={triggerClass}
            style={textStyle}
            aria-expanded={openMenu === "products"}
            onClick={() =>
              setOpenMenu(openMenu === "products" ? null : "products")
            }
          >
            محصولات
            <FiChevronDown
              className={`h-4 w-4 transition-transform ${
                openMenu === "products" ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>
      )}

      {categoryItems.length > 0 && (
        <div
          className="py-3"
          onMouseEnter={() => setOpenMenu("categories")}
        >
          <button
            type="button"
            className={triggerClass}
            style={textStyle}
            aria-expanded={openMenu === "categories"}
            onClick={() =>
              setOpenMenu(
                openMenu === "categories" ? null : "categories"
              )
            }
          >
            دسته‌بندی‌ها
            <FiChevronDown
              className={`h-4 w-4 transition-transform ${
                openMenu === "categories" ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>
      )}

      {mainItems
        .filter((item) => item.link !== "/")
        .map((item) => {
          const isExternal = /^https?:\/\//i.test(item.link);

          return isExternal ? (
            <a
              key={item.id}
              href={item.link}
              target="_blank"
              rel="noreferrer"
              className={triggerClass}
              style={textStyle}
            >
              {item.label}
            </a>
          ) : (
            <Link
              key={item.id}
              to={item.link || "/"}
              className={triggerClass}
              style={textStyle}
              onClick={() => setOpenMenu(null)}
            >
              {item.label}
            </Link>
          );
        })}

      {renderDropdown("products", "محصولات", productItems)}
      {renderDropdown("categories", "دسته‌بندی‌ها", categoryItems)}
    </nav>
  );
}

export default DesktopMenu;
