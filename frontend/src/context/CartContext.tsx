'use client';
import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '@/utils/api';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';

interface CartItem {
  cart_item_id: number;
  variant_id: number;
  product_name: string;
  size: string;
  color: string;
  quantity: number;
  price: number;
  image_path: string;
}

interface CartContextType {
  items: CartItem[];
  addToCart: (variantId: number, quantity: number) => Promise<void>;
  removeFromCart: (itemId: number) => Promise<void>;
  updateQuantity: (itemId: number, quantity: number) => Promise<void>;
  clearCart: () => Promise<void>;
  totalItems: number;
  subtotal: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const { user } = useAuth();

  const fetchCart = async () => {
    try {
      const response = await api.get('/cart');
      setItems(response.data.data.items);
    } catch (error: any) {
      // Only show error if it's not a 401 (unauthorized) and not a network error
      if (error.response?.status !== 401 && error.code !== 'ERR_NETWORK') {
        console.error('Failed to fetch cart:', error);
      }
    }
  };

  useEffect(() => {
    fetchCart();
  }, [user]);

  const addToCart = async (variantId: number, quantity: number) => {
    try {
      const response = await api.post('/cart/items', { variant_id: variantId, quantity });
      setItems(response.data.data.items);
      toast.success('Added to cart');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to add to cart');
    }
  };

  const removeFromCart = async (itemId: number) => {
    try {
      await api.delete(`/cart/items/${itemId}`);
      setItems(items.filter(item => item.cart_item_id !== itemId));
      toast.success('Removed from cart');
    } catch (error) {
      toast.error('Failed to remove item');
    }
  };

  const updateQuantity = async (itemId: number, quantity: number) => {
    try {
      await api.put(`/cart/items/${itemId}`, { quantity });
      setItems(items.map(item =>
        item.cart_item_id === itemId ? { ...item, quantity } : item
      ));
    } catch (error) {
      toast.error('Failed to update quantity');
    }
  };

  const clearCart = async () => {
    try {
      await api.delete('/cart/clear');
      setItems([]);
      toast.success('Cart cleared');
    } catch (error) {
      toast.error('Failed to clear cart');
    }
  };

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  return (
    <CartContext.Provider value={{
      items,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      totalItems,
      subtotal,
    }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
};