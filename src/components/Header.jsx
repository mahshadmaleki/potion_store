
import { useState, useEffect, useContext } from "react";
import {
  FiMenu,
  FiShoppingBag,
  FiSearch,
  FiX,
  FiUser,
  FiLogOut,
} from "react-icons/fi";
import { CartContext } from "../context/CartContext";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

import MobileMenu from "./MobileMenu";
import Searchbox from "./Searchbox";
import DesktopMenu from "./DesktopMenu";

const API = "http://localhost:5000/api";

function Header() {
  const navigate = useNavigate();
  const { user, isLoggedIn, logout } = useAuth();

  const [profileOpen, setProfileOpen] = useState(false);
  const [isShow, setIsShow] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const [headerSettings, setHeaderSettings] = useState({
    logo_type: "text",
    logo_text: "poshen",
    logo_image_url: null,
    logo_size: "medium",
  });

  const { cartItems } = useContext(CartContext);

  useEffect(() => {
    async function loadHeaderSettings() {
      try {
        const response = await fetch(`${API}/homepage/header-settings`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error("دریافت تنظیمات هدر ناموفق بود");
        }

        if (data.settings) {
          setHeaderSettings({
            logo_type: data.settings.logo_type || "text",
            logo_text: data.settings.logo_text || "poshen",
            logo_image_url: data.settings.logo_image_url || null,
            logo_size: data.settings.logo_size || "medium",
          });
        }
      } catch (error) {
        console.error("خطا در دریافت تنظیمات هدر:", error);
      }
    }

    loadHeaderSettings();
  }, []);

  function getLogoImageUrl() {
    const url = headerSettings.logo_image_url;

    if (!url) return "";

    return url.startsWith("http")
      ? url
      : `http://localhost:5000${url}`;
  }

  const desktopLogoSizes = {
    small: "max-h-8 max-w-[110px]",
    medium: "max-h-12 max-w-[160px]",
    large: "max-h-16 max-w-[220px]",
  };

  function renderLogo() {
    if (
      headerSettings.logo_type === "image" &&
      headerSettings.logo_image_url
    ) {
      return (
        <img
          src={getLogoImageUrl()}
          alt="Poshen"
          className={`w-auto object-contain ${
            desktopLogoSizes[headerSettings.logo_size] ||
            desktopLogoSizes.medium
          }`}
        />
      );
    }

    return (
      <span>
        {headerSettings.logo_text || "poshen"}
      </span>
    );
  }

  return (
    <>
      <section
        className="
          sticky
          top-0
          z-[60]
          flex
          w-full
          flex-col
          gap-3
          bg-[var(--site-background)]
          px-4
          py-3
          md:px-10
          md:py-6
          lg:px-14
          lg:py-5
          xl:px-16
          xl:py-3
        "
        style={{
          borderRadius: "var(--site-radius)",
          color: "var(--site-text)",
        }}
      >
        <div className="flex flex-col gap-5 xl:gap-3">
          {/* Top Row */}
          <div className="flex items-center justify-between">

            {/* Menu + Search - Mobile */}
            <div className="flex items-center gap-3 lg:hidden">
              {isMenuOpen ? (
                <FiX
                  size={21}
                  onClick={() => setIsMenuOpen(false)}
                  className="cursor-pointer md:h-8 md:w-8"
                />
              ) : (
                <FiMenu
                  size={21}
                  onClick={() => setIsMenuOpen(true)}
                  className="cursor-pointer md:h-8 md:w-8"
                />
              )}

              <FiSearch
                size={17}
                onClick={() => setIsShow(!isShow)}
                className="cursor-pointer md:h-7 md:w-7"
              />
            </div>

            {/* Logo */}
            <Link
              to="/"
              className="
                font-serif
                text-2xl
                font-semibold
                tracking-wide
                text-[var(--site-primary)]
                md:text-3xl
                lg:text-[42px]
                xl:text-[38px]
              "
            >
              {renderLogo()}
            </Link>

            {/* Desktop Search + User + Cart */}
            <div className="flex items-center gap-3 md:gap-5 lg:gap-4 xl:gap-3">

              {/* Desktop Search */}
              <div className="hidden lg:block">
                <Searchbox />
              </div>

              {/* User */}
              <div className="relative hidden lg:block">
                <button
                  type="button"
                  onClick={() => {
                    if (!isLoggedIn) {
                      window.location.href = "/login";
                      return;
                    }

                    setProfileOpen((prev) => !prev);
                  }}
                  aria-label="پروفایل کاربر"
                  aria-expanded={profileOpen}
                  className="
                    relative
                    flex
                    items-center
                    justify-center
                    rounded-[var(--site-radius)]
                    bg-[var(--site-secondary)]
                    transition
                    hover:opacity-80
                    lg:h-11
                    lg:w-11
                    xl:h-10
                    xl:w-10
                  "
                >
                  {isLoggedIn ? (
                    <span className="text-lg font-semibold text-[var(--site-primary)]">
                      {user?.fullName?.trim()?.charAt(0) || "ک"}
                    </span>
                  ) : (
                    <FiUser
                      className="
                        h-5
                        w-5
                        text-[var(--site-primary)]
                        lg:h-5
                        lg:w-5
                      "
                    />
                  )}
                </button>

                {isLoggedIn && profileOpen && (
                  <div
                    className="
                      absolute
                      left-0
                      top-full
                      z-50
                      mt-2
                      w-52
                      rounded-[var(--site-radius)]
                      border
                      border-[var(--site-secondary)]
                      bg-[var(--site-background)]
                      p-3
                      shadow-lg
                    "
                    dir="rtl"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate("/account");
                      }}
                      className="w-full rounded-[var(--site-radius)] px-3 py-2 text-right transition hover:opacity-80"
                    >
                      <p className="truncate font-medium text-[var(--site-primary)]">
                        {user?.fullName}
                      </p>

                      <p
                        className="mt-1 text-sm opacity-70"
                        dir="ltr"
                      >
                        {user?.phone}
                      </p>
                    </button>

                    <div className="my-3 border-t border-[var(--site-secondary)]" />

                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setProfileOpen(false);
                      }}
                      className="
                        flex
                        w-full
                        items-center
                        gap-2
                        rounded-[var(--site-radius)]
                        px-3
                        py-2
                        text-sm
                        text-[var(--site-accent)]
                        transition
                        hover:opacity-80
                      "
                    >
                      <FiLogOut size={17} />
                      خروج از حساب
                    </button>
                  </div>
                )}
              </div>

              {/* Cart */}
              <Link
                to="/cart"
                className="
                  relative
                  flex
                  h-7
                  w-7
                  items-center
                  justify-center
                  rounded-[var(--site-radius)]
                  bg-[var(--site-secondary)]
                  md:h-10
                  md:w-10
                  lg:h-11
                  lg:w-11
                  xl:h-10
                  xl:w-10
                "
              >
                <FiShoppingBag
                  className="
                    h-4
                    w-4
                    text-[var(--site-primary)]
                    md:h-6
                    md:w-6
                    lg:h-5
                    lg:w-5
                  "
                />

                <span
                  className="
                    absolute
                    -right-1
                    -top-1
                    flex
                    h-3.5
                    w-3.5
                    items-center
                    justify-center
                    rounded-full
                    bg-[var(--site-accent)]
                    text-[7px]
                    text-white
                    md:h-5
                    md:w-5
                    md:text-[9px]
                    lg:h-5
                    lg:w-5
                  "
                >
                  {cartItems.reduce(
                    (total, item) => total + item.quantity,
                    0
                  )}
                </span>
              </Link>
            </div>
          </div>

          {/* Desktop Menu */}
          <DesktopMenu />
        </div>

        {/* Mobile Search */}
        {isShow && (
          <div className="lg:hidden">
            <Searchbox />
          </div>
        )}

        {/* Mobile Drawer */}
        <MobileMenu
          isOpen={isMenuOpen}
          onClose={() => setIsMenuOpen(false)}
          logo={headerSettings}
        />
      </section>
    </>
  );
}

export default Header;
