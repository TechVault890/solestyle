'use client';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function AdminDashboard() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && (!user || user.role !== 'admin')) {
      router.push('/');
    }
  }, [user, loading, router]);

  if (loading) return <div>Loading...</div>;
  if (!user || user.role !== 'admin') return null;

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Admin Dashboard</h1>
      <div className="grid md:grid-cols-2 gap-6">
        <Link href="/admin/products" className="bg-surface p-6 rounded-lg border border-border hover:border-primary transition">
          <h2 className="text-xl font-bold mb-2">Product Management</h2>
          <p className="text-text/70">Add, edit, or remove products</p>
        </Link>
        <Link href="/admin/orders" className="bg-surface p-6 rounded-lg border border-border hover:border-primary transition">
          <h2 className="text-xl font-bold mb-2">Order Management</h2>
          <p className="text-text/70">View and update orders</p>
        </Link>
      </div>
    </div>
  );
}