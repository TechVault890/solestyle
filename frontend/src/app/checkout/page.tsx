'use client';
import { useState } from 'react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import api from '@/utils/api';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

export default function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const { user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [address, setAddress] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    address_line1: '',
    city: '',
    state: '',
    postal_code: '',
    phone: user?.phone || '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Create order (simplified - we should create address first)
      const response = await api.post('/orders', {
        shipping_address: address,
        billing_address: address,
        payment_method: 'cash',
      });
      toast.success('Order placed successfully!');
      clearCart();
      router.push(`/orders/${response.data.data.order_id}`);
    } catch (error) {
      toast.error('Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Checkout</h1>
      <div className="grid md:grid-cols-2 gap-8">
        <div>
          <h2 className="text-xl font-bold mb-4">Shipping Information</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="First Name"
                value={address.first_name}
                onChange={e => setAddress({ ...address, first_name: e.target.value })}
                className="p-2 border border-border rounded bg-surface"
                required
              />
              <input
                type="text"
                placeholder="Last Name"
                value={address.last_name}
                onChange={e => setAddress({ ...address, last_name: e.target.value })}
                className="p-2 border border-border rounded bg-surface"
                required
              />
            </div>
            <input
              type="text"
              placeholder="Address Line 1"
              value={address.address_line1}
              onChange={e => setAddress({ ...address, address_line1: e.target.value })}
              className="w-full p-2 border border-border rounded bg-surface"
              required
            />
            <div className="grid grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="City"
                value={address.city}
                onChange={e => setAddress({ ...address, city: e.target.value })}
                className="p-2 border border-border rounded bg-surface"
                required
              />
              <input
                type="text"
                placeholder="State"
                value={address.state}
                onChange={e => setAddress({ ...address, state: e.target.value })}
                className="p-2 border border-border rounded bg-surface"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="Postal Code"
                value={address.postal_code}
                onChange={e => setAddress({ ...address, postal_code: e.target.value })}
                className="p-2 border border-border rounded bg-surface"
                required
              />
              <input
                type="tel"
                placeholder="Phone"
                value={address.phone}
                onChange={e => setAddress({ ...address, phone: e.target.value })}
                className="p-2 border border-border rounded bg-surface"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary text-white py-3 rounded-lg hover:bg-primary-dark"
            >
              {loading ? 'Processing...' : 'Place Order'}
            </button>
          </form>
        </div>
        <div>
          <h2 className="text-xl font-bold mb-4">Order Summary</h2>
          <div className="bg-surface p-4 rounded-lg border border-border">
            {items.map(item => (
              <div key={item.cart_item_id} className="flex justify-between mb-2">
                <span>{item.product_name} x {item.quantity}</span>
                <span>${(item.price * item.quantity).toFixed(2)}</span>
              </div>
            ))}
            <div className="border-t border-border mt-4 pt-4 flex justify-between font-bold">
              <span>Total</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}