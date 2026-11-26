
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useEffect } from "react";

import MainLayout from "../src/layout/MainLayout";

import Home from "../src/pages/Home";
import Products from "./pages/Products";
import ProductDetails from "./pages/ProductDetails";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import OrderSuccess from "./pages/OrderSuccess";
import Login from "./pages/Login";
import Register from "./pages/register";
import VerifyCode from "./pages/VerifyCode";
import Wishlist from "./pages/Wishlist";
import NewCollection from "./pages/NewCollection";
import ScrollToTop from "./components/ScrollToTop";
import FAQ from "./pages/FAQ";
import Shipping from "./pages/Shipping";
import Returns from "./pages/Returns";
import Account from "./pages/Account";

import { CartProvider } from "./context/CartContext";
import { AuthProvider } from "./context/AuthContext";
import { WishlistProvider } from "./context/WishlistContext";

import "./App.css";

// Admin pages
import AdminLogin from "./pages/admin/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";

function App() {
useEffect(() => {
  const loadAppearanceSettings = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/appearance");

      if (!response.ok) {
        throw new Error("خطا در دریافت تنظیمات ظاهر سایت");
      }

      const data = await response.json();
      const settings = data.settings || data.appearance || data;
      const root = document.documentElement;

      const appearance = {
        "--site-primary": settings.primary_color || "#3B3030",
        "--site-secondary": settings.secondary_color || "#E9DAD5",
        "--site-accent": settings.accent_color || "#C98F92",
        "--site-background": settings.background_color || "#FFFFFF",
        "--site-text": settings.text_color || "#3B3030",
        "--site-font": settings.font_family || "Vazirmatn",
        "--site-radius": settings.border_radius || "12px",
      };

      Object.entries(appearance).forEach(([property, value]) => {
        root.style.setProperty(property, value);
      });

      document.body.style.fontFamily =
        `"${settings.font_family || "Vazirmatn"}", sans-serif`;
    } catch (error) {
      console.error("خطا در دریافت تنظیمات ظاهر:", error);
    }
  };

  loadAppearanceSettings();
}, []);

  return (
    <WishlistProvider>
      <CartProvider>
        <AuthProvider>
          <BrowserRouter>
            <ScrollToTop />

            <Routes>
              {/* Admin routes - without MainLayout */}
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/admin/*" element={<AdminDashboard />} />
              {/* Store routes */}
              <Route
                path="/*"
                element={
                  <MainLayout>
                    <Routes>
                      <Route path="/" element={<Home />} />
                      <Route path="/products" element={<Products />} />
                      <Route path="/products/:id" element={<ProductDetails />} />
                      <Route path="/about" element={<About />} />
                      <Route path="/contact" element={<Contact />} />
                      <Route path="/cart" element={<Cart />} />
                      <Route path="/checkout" element={<Checkout />} />
                      <Route path="/order-success" element={<OrderSuccess />} />
                      <Route path="/login" element={<Login />} />
                      <Route path="/register" element={<Register />} />
                      <Route path="/verify-code" element={<VerifyCode />} />
                      <Route path="/wishlist" element={<Wishlist />} />
                      <Route path="/collections/new" element={<NewCollection />} />
                      <Route path="/faq" element={<FAQ />} />
                      <Route path="/shipping" element={<Shipping />} />
                      <Route path="/returns" element={<Returns />} />
                      <Route path="/account" element={<Account />} />
                    </Routes>
                  </MainLayout>
                }
              />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </CartProvider>
    </WishlistProvider>
  );
}

export default App;
