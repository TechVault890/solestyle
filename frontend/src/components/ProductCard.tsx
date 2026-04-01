import Image from 'next/image';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';

export default function ProductCard({ product }: { product: any }) {
  const { addToCart } = useCart();

  const handleAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (product.variants && product.variants.length) {
      await addToCart(product.variants[0].variant_id, 1);
    }
  };

  return (
    <Link href={`/products/${product.product_id}`} className="group">
      <div className="bg-surface rounded-lg overflow-hidden hover:shadow-xl transition border border-border">
        <div className="relative h-64">
          <Image
            src={product.primary_image ? `http://localhost:5000${product.primary_image}` : '/placeholder.jpg'}
            alt={product.name}
            fill
            className="object-cover group-hover:scale-105 transition"
          />
        </div>
        <div className="p-4">
          <h3 className="font-semibold text-lg mb-1">{product.name}</h3>
          <p className="text-primary font-bold">${product.min_price || product.price}</p>
          <button
            onClick={handleAdd}
            className="mt-3 w-full bg-primary text-white py-2 rounded hover:bg-primary-dark transition"
          >
            Add to Cart
          </button>
        </div>
      </div>
    </Link>
  );
}