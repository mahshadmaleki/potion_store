import { createContext, useContext, useState } from "react";

const AuthContext = createContext();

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

  // خروج کاربر
  function logout() {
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