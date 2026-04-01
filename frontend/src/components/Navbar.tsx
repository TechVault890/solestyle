'use client';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { ShoppingBagIcon, UserIcon } from '@heroicons/react/24/outline';
import NotificationBell from './NotificationBell';

export default function Navbar() {
  const { totalItems } = useCart();
  const { user, logout } = useAuth();

  return (
    <nav className="fixed top-0 w-full bg-surface/90 backdrop-blur-md border-b border-border z-50">
      <div className="container mx-auto px-4 py-3 flex justify-between items-center">
        <Link href="/" className="text-2xl font-bold text-primary">
          SoleStyle
        </Link>

        <div className="flex items-center gap-6">
          <Link href="/products" className="hover:text-primary transition">Shop</Link>
          {user && user.role === 'admin' && (
            <Link href="/admin" className="hover:text-primary transition">Admin</Link>
          )}
          <Link href="/cart" className="relative">
            <ShoppingBagIcon className="w-6 h-6" />
            {totalItems > 0 && (
              <span className="absolute -top-2 -right-2 bg-accent text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {totalItems}
                // Inside the navbar, after the cart icon, add:
{user && user.role === 'admin' && (
  <NotificationBell />
)}
              </span>
            )}
          </Link>
          {user ? (
            <div className="flex items-center gap-2">
              <span>Hi, {user.first_name}</span>
              <button onClick={logout} className="text-sm text-accent">Logout</button>
            </div>
          ) : (
            <Link href="/auth/login">
              <UserIcon className="w-6 h-6" />
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}