'use client';
import { useCart } from '@/context/CartContext';
import Image from 'next/image';
import Link from 'next/link';

export default function CartPage() {
  const { items, updateQuantity, removeFromCart, subtotal } = useCart();

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-bold mb-4">Your cart is empty</h2>
        <Link href="/products" className="bg-primary text-white px-6 py-2 rounded-lg inline-block">
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Shopping Cart</h1>
      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          {items.map(item => (
            <div key={item.cart_item_id} className="flex gap-4 bg-surface p-4 rounded-lg border border-border">
              <div className="relative w-24 h-24 flex-shrink-0">
                <Image
                  src={item.image_path ? `http://localhost:5000${item.image_path}` : '/placeholder.jpg'}
                  alt={item.product_name}
                  fill
                  className="object-cover rounded"
                />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold">{item.product_name}</h3>
                <p className="text-sm text-text/70">Size: {item.size} | Color: {item.color}</p>
                <p className="text-primary">${item.price}</p>
                <div className="flex items-center gap-2 mt-2">
                  <select
                    value={item.quantity}
                    onChange={e => updateQuantity(item.cart_item_id, parseInt(e.target.value))}
                    className="bg-background border border-border rounded p-1"
                  >
                    {[...Array(10).keys()].map(i => <option key={i+1} value={i+1}>{i+1}</option>)}
                  </select>
                  <button onClick={() => removeFromCart(item.cart_item_id)} className="text-accent text-sm">
                    Remove
                  </button>
                </div>
              </div>
              <div className="text-right">
                <p className="font-bold">${(item.price * item.quantity).toFixed(2)}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="bg-surface p-6 rounded-lg border border-border h-fit">
          <h2 className="text-xl font-bold mb-4">Order Summary</h2>
          <div className="flex justify-between mb-2">
            <span>Subtotal</span>
            <span>${subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between mb-4 text-sm text-text/70">
            <span>Shipping</span>
            <span>Calculated at checkout</span>
          </div>
          <div className="border-t border-border my-4 pt-4 flex justify-between font-bold">
            <span>Total</span>
            <span>${subtotal.toFixed(2)}</span>
          </div>
          <Link href="/checkout" className="block w-full bg-primary text-white text-center py-2 rounded hover:bg-primary-dark">
            Proceed to Checkout
          </Link>
        </div>
      </div>
    </div>
  );
}