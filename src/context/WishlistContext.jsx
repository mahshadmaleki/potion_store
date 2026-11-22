
import { createContext, useContext, useEffect, useState } from "react";

const WishlistContext = createContext();

export function WishlistProvider({ children }) {
  const [wishlist, setWishlist] = useState(() => {
    try {
      const savedWishlist = localStorage.getItem("poshen-wishlist");
      return savedWishlist ? JSON.parse(savedWishlist) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("poshen-wishlist", JSON.stringify(wishlist));
  }, [wishlist]);

  function toggleWishlist(product) {
    setWishlist((prev) => {
      const exists = prev.some((item) => item.id === product.id);

      return exists
        ? prev.filter((item) => item.id !== product.id)
        : [...prev, product];
    });
  }

  function isFavorite(productId) {
    return wishlist.some((item) => item.id === productId);
  }

  return (
    <WishlistContext.Provider
      value={{ wishlist, toggleWishlist, isFavorite }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  return useContext(WishlistContext);
}
