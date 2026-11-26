
import { createContext, useContext, useState } from "react";

const AuthContext = createContext();

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem("poshen-user");
      return savedUser ? JSON.parse(savedUser) : null;
    } catch (error) {
      console.error("خطا در خواندن اطلاعات کاربر:", error);
      localStorage.removeItem("poshen-user");
      return null;
    }
  });

  // ورود کاربر و ذخیره اطلاعات و توکن
  function login(userData) {
    if (!userData || !userData.token) {
      console.error("توکن ورود دریافت نشده است.");
      return;
    }

    localStorage.setItem("poshen-user", JSON.stringify(userData));
    setUser(userData);
  }

  // خروج کاربر و باطل کردن نشست در سرور
  async function logout() {
    if (!user?.token) {
      localStorage.removeItem("poshen-user");
      setUser(null);
      return;
    }

    const response = await fetch(`${API_URL}/api/auth/logout`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${user.token}`,
      },
    });

    let data = {};

    try {
      data = await response.json();
    } catch (error) {
      // ممکن است پاسخ سرور JSON نباشد
    }

    if (!response.ok) {
      throw new Error(
        data.message || "خروج از حساب انجام نشد. لطفاً دوباره تلاش کنید."
      );
    }

    // فقط پس از تأیید سرور، اطلاعات ورود از مرورگر پاک می‌شود
    localStorage.removeItem("poshen-user");
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoggedIn: Boolean(user?.token),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
