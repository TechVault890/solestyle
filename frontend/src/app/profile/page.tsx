'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '@/utils/api';
import toast from 'react-hot-toast';
import Link from 'next/link';

export default function ProfilePage() {
  const { user, login } = useAuth();
  const [profile, setProfile] = useState({
    first_name: '',
    last_name: '',
    phone: '',
  });
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (user) {
      setProfile({
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        phone: user.phone || '',
      });
      fetchOrders();
    }
  }, [user]);

  const fetchOrders = async () => {
    try {
      const response = await api.get('/orders');
      setOrders(response.data.data.orders);
    } catch (error) {
      console.error('Failed to fetch orders', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdating(true);
    try {
      await api.put('/auth/profile', profile);
      toast.success('Profile updated');
      // Update user context
      login(user.email, 'dummy'); // we don't have password; better to refresh profile
      window.location.reload(); // simple refresh
    } catch (error) {
      toast.error('Failed to update profile');
    } finally {
      setUpdating(false);
    }
  };

  if (!user) return <div className="p-8 text-center">Please login to view your profile.</div>;

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">My Profile</h1>
      <div className="grid md:grid-cols-2 gap-8">
        {/* Profile Form */}
        <div className="bg-surface p-6 rounded-lg border border-border">
          <h2 className="text-xl font-semibold mb-4">Personal Information</h2>
          <form onSubmit={handleUpdate} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">First Name</label>
              <input
                type="text"
                value={profile.first_name}
                onChange={(e) => setProfile({ ...profile, first_name: e.target.value })}
                className="w-full p-2 border border-border rounded bg-background"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Last Name</label>
              <input
                type="text"
                value={profile.last_name}
                onChange={(e) => setProfile({ ...profile, last_name: e.target.value })}
                className="w-full p-2 border border-border rounded bg-background"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Phone</label>
              <input
                type="tel"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                className="w-full p-2 border border-border rounded bg-background"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Email</label>
              <input
                type="email"
                value={user.email}
                disabled
                className="w-full p-2 border border-border rounded bg-background opacity-70"
              />
            </div>
            <button
              type="submit"
              disabled={updating}
              className="w-full bg-primary text-white py-2 rounded hover:bg-primary-dark"
            >
              {updating ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>

        {/* Order History */}
        <div className="bg-surface p-6 rounded-lg border border-border">
          <h2 className="text-xl font-semibold mb-4">Order History</h2>
          {loading ? (
            <p>Loading orders...</p>
          ) : orders.length === 0 ? (
            <p>No orders yet.</p>
          ) : (
            <div className="space-y-4">
              {orders.map((order: any) => (
                <div key={order.order_id} className="border border-border rounded p-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-semibold">Order #{order.order_number}</p>
                      <p className="text-sm text-text/70">{new Date(order.created_at).toLocaleDateString()}</p>
                      <p className="text-sm">Status: <span className={`capitalize ${order.status === 'delivered' ? 'text-green-500' : 'text-yellow-500'}`}>{order.status}</span></p>
                      <p className="text-sm">Total: ${order.total_amount}</p>
                    </div>
                    <Link
                      href={`/orders/${order.order_id}`}
                      className="text-primary hover:underline text-sm"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}