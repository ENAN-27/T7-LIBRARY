import React, { createContext, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Book } from '../types';
import { getEffectivePrice } from '../utils/formatters';

interface CartContextType {
  items: Book[];
  addToCart: (book: Book) => void;
  removeFromCart: (bookId: string) => void;
  clearCart: () => void;
  isInCart: (bookId: string) => boolean;
  subtotal: number;
  itemCount: number;
}

const CartContext = createContext<CartContextType>({} as CartContextType);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<Book[]>(() => {
    try {
      const saved = localStorage.getItem('t7_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('t7_cart', JSON.stringify(items));
  }, [items]);

  const addToCart = (book: Book) => {
    if (items.some((i) => i.id === book.id)) {
      toast('This book is already in your cart', { icon: '📚' });
      return;
    }
    setItems((prev) => [...prev, book]);
    toast.success(`Added "${book.title}" to cart`);
  };

  const removeFromCart = (bookId: string) => {
    setItems((prev) => prev.filter((i) => i.id !== bookId));
    toast.success('Removed from cart');
  };

  const clearCart = () => {
    setItems([]);
    localStorage.removeItem('t7_cart');
  };

  const isInCart = (bookId: string) => items.some((i) => i.id === bookId);

  const subtotal = items.reduce(
    (sum, book) => sum + getEffectivePrice(book.price, book.discountPrice),
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        removeFromCart,
        clearCart,
        isInCart,
        subtotal,
        itemCount: items.length
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);