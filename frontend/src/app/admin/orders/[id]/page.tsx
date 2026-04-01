'use client';
import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/utils/api';
import toast from 'react-hot-toast';

export default function UserOrderDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const fetchOrder = async () => {
    try {
      // This endpoint should be accessible by the user (protect middleware)
      const response = await api.get(`/orders/${id}`);
      setOrder(response.data.data.order);
    } catch (error) {
      toast.error('Failed to load order');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="p-8">Loading...</div>;
  if (!order) return <div className="p-8">Order not found</div>;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Order #{order.order_number}</h1>
        <button
          onClick={() => router.back()}
          className="text-primary hover:underline"
        >
          ← Back
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Order Details */}
        <div className="bg-surface p-6 rounded-lg border border-border">
          <h2 className="text-xl font-semibold mb-4">Order Information</h2>
          <div className="space-y-2">
            <p><strong>Date:</strong> {new Date(order.created_at).toLocaleString()}</p>
            <p><strong>Status:</strong> <span className="capitalize">{order.status}</span></p>
            <p><strong>Payment Status:</strong> {order.payment_status}</p>
            <p><strong>Subtotal:</strong> ${order.subtotal}</p>
            <p><strong>Tax:</strong> ${order.tax_amount}</p>
            <p><strong>Shipping:</strong> ${order.shipping_cost}</p>
            <p><strong>Total:</strong> ${order.total_amount}</p>
          </div>
        </div>

        {/* Shipping Address */}
        <div className="bg-surface p-6 rounded-lg border border-border">
          <h2 className="text-xl font-semibold mb-4">Shipping Address</h2>
          {order.shipping_address ? (
            <div>
              <p>{order.shipping_address.first_name} {order.shipping_address.last_name}</p>
              <p>{order.shipping_address.address_line1}</p>
              {order.shipping_address.address_line2 && <p>{order.shipping_address.address_line2}</p>}
              <p>{order.shipping_address.city}, {order.shipping_address.state} {order.shipping_address.postal_code}</p>
              <p>{order.shipping_address.country}</p>
              <p>Phone: {order.shipping_address.phone}</p>
            </div>
          ) : <p>No shipping address</p>}
        </div>
      </div>

      {/* Order Items */}
      <div className="mt-8">
        <h2 className="text-xl font-semibold mb-4">Order Items</h2>
        <div className="bg-surface rounded-lg border border-border overflow-hidden">
          <table className="min-w-full divide-y divide-border">
            <thead className="bg-primary/10">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase">Product</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase">Size</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase">Color</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase">Quantity</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase">Unit Price</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {order.items.map((item: any) => (
                <tr key={item.order_item_id}>
                  <td className="px-6 py-4">{item.product_name}</td>
                  <td className="px-6 py-4">{item.size}</td>
                  <td className="px-6 py-4">{item.color}</td>
                  <td className="px-6 py-4">{item.quantity}</td>
                  <td className="px-6 py-4">${item.unit_price}</td>
                  <td className="px-6 py-4">${item.total_price}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}