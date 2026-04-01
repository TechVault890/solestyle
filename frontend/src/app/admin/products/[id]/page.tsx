'use client';
import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import api from '@/utils/api';
import Image from 'next/image';
import { useCart } from '@/context/CartContext';
import toast from 'react-hot-toast';
import ProductCard from '@/components/ProductCard';

interface Variant {
  variant_id: number;
  size: string;
  color: string;
  price: number;
  sale_price: number | null;
  quantity: number;
  images: { image_path: string; is_primary: boolean }[];
}

export default function ProductDetail() {
  const { id } = useParams();
  const [product, setProduct] = useState<any>(null);
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [relatedProducts, setRelatedProducts] = useState<any[]>([]);
  const [loadingRelated, setLoadingRelated] = useState(false);
  const { addToCart } = useCart();

  useEffect(() => {
    if (id) {
      api.get(`/products/${id}`).then(res => {
        const productData = res.data.data.product;
        setProduct(productData);
        if (productData.variants?.length) {
          setSelectedVariant(productData.variants[0]);
        }
        // Fetch related products (same brand, exclude current)
        fetchRelatedProducts(productData.brand_id, productData.product_id);
      });
    }
  }, [id]);

  const fetchRelatedProducts = async (brandId: number, productId: number) => {
    if (!brandId) return;
    setLoadingRelated(true);
    try {
      const response = await api.get(`/products?brand=${brandId}&limit=4`);
      // Filter out the current product (in case it appears)
      const filtered = response.data.data.products.filter(p => p.product_id !== productId);
      setRelatedProducts(filtered);
    } catch (error) {
      console.error('Failed to fetch related products', error);
    } finally {
      setLoadingRelated(false);
    }
  };

  const handleAddToCart = async () => {
    if (!selectedVariant) return;
    await addToCart(selectedVariant.variant_id, quantity);
  };

  if (!product) return <div className="container mx-auto px-4 py-8">Loading...</div>;

  const mainImage = selectedVariant?.images?.find(img => img.is_primary)?.image_path ||
                    selectedVariant?.images?.[0]?.image_path ||
                    product.variants?.[0]?.images?.[0]?.image_path;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid md:grid-cols-2 gap-8">
        {/* Image */}
        <div className="bg-surface rounded-lg overflow-hidden">
          {mainImage && (
            <Image
              src={`http://localhost:5000${mainImage}`}
              alt={product.name}
              width={600}
              height={600}
              className="w-full object-cover"
            />
          )}
        </div>

        {/* Details */}
        <div>
          <h1 className="text-3xl font-bold mb-2">{product.name}</h1>
          <p className="text-primary text-2xl font-bold mb-4">
            ${selectedVariant?.sale_price || selectedVariant?.price}
          </p>
          <p className="text-text/80 mb-6">{product.description}</p>

          {/* Variant Selection */}
          {product.variants && (
            <>
              <div className="mb-4">
                <label className="block mb-2">Size</label>
                <div className="flex gap-2">
                  {[...new Set(product.variants.map((v: Variant) => v.size))].map(size => (
                    <button
                      key={size}
                      onClick={() => {
                        const newVariant = product.variants.find((v: Variant) => v.size === size && v.color === selectedVariant?.color);
                        if (newVariant) setSelectedVariant(newVariant);
                      }}
                      className={`px-4 py-2 border rounded ${
                        selectedVariant?.size === size ? 'bg-primary text-white' : 'hover:bg-surface'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mb-4">
                <label className="block mb-2">Color</label>
                <div className="flex gap-2">
                  {[...new Set(product.variants.map((v: Variant) => v.color))].map(color => (
                    <button
                      key={color}
                      onClick={() => {
                        const newVariant = product.variants.find((v: Variant) => v.color === color && v.size === selectedVariant?.size);
                        if (newVariant) setSelectedVariant(newVariant);
                      }}
                      className={`px-4 py-2 border rounded ${
                        selectedVariant?.color === color ? 'bg-primary text-white' : 'hover:bg-surface'
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Quantity */}
          <div className="mb-6">
            <label className="block mb-2">Quantity</label>
            <input
              type="number"
              min="1"
              max={selectedVariant?.quantity || 10}
              value={quantity}
              onChange={(e) => setQuantity(parseInt(e.target.value))}
              className="w-24 p-2 border border-border rounded bg-surface"
            />
          </div>

          <button
            onClick={handleAddToCart}
            disabled={!selectedVariant || selectedVariant.quantity === 0}
            className="w-full bg-primary text-white py-3 rounded-lg hover:bg-primary-dark disabled:opacity-50"
          >
            Add to Cart
          </button>
        </div>
      </div>

      {/* Reviews Section (already there, keep it) */}
      {/* ... existing review section ... */}

      {/* Related Products Section */}
      {relatedProducts.length > 0 && (
        <div className="mt-16">
          <h2 className="text-2xl font-bold mb-6">You May Also Like</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {relatedProducts.map((prod) => (
              <ProductCard key={prod.product_id} product={prod} />
            ))}
          </div>
        </div>
      )}
      {loadingRelated && (
        <div className="mt-16 text-center">Loading recommendations...</div>
      )}
    </div>
  );
}