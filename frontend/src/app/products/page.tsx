'use client';
import { useState, useEffect } from 'react';
import api from '@/utils/api';
import ProductCard from '@/components/ProductCard';

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [filters, setFilters] = useState({
    category: '',
    gender: '',
    age_group: '',
    size: '',
    color: '',
    min_price: '',
    max_price: '',
    sort: 'newest'
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProducts();
  }, [filters]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.category) params.append('category', filters.category);
      if (filters.gender) params.append('gender', filters.gender);
      if (filters.age_group) params.append('age_group', filters.age_group);
      if (filters.size) params.append('size', filters.size);
      if (filters.min_price) params.append('min_price', filters.min_price);
      if (filters.max_price) params.append('max_price', filters.max_price);
      if (filters.sort) params.append('sort', filters.sort);
      const response = await api.get(`/products?${params}`);
      setProducts(response.data.data.products);
    } catch (error) {
      console.error('Failed to fetch products:', error);
    } finally {
      setLoading(false);
    }
  };

  const sizes = ['6', '7', '8', '9', '10', '11', '12'];
  const colors = ['Black', 'White', 'Red', 'Blue', 'Gray'];

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex gap-8">
        {/* Sidebar Filters */}
        <div className="w-64 flex-shrink-0">
          <h3 className="font-semibold mb-4">Filters</h3>

          <div className="mb-6">
            <label className="block text-sm font-medium mb-2">Gender</label>
            <div className="space-y-1">
              {['men', 'women', 'kids', 'unisex'].map(g => (
                <label key={g} className="flex items-center">
                  <input
                    type="radio"
                    name="gender"
                    value={g}
                    checked={filters.gender === g}
                    onChange={(e) => setFilters({ ...filters, gender: e.target.value })}
                    className="mr-2"
                  />
                  {g.charAt(0).toUpperCase() + g.slice(1)}
                </label>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium mb-2">Age Group</label>
            <div className="space-y-1">
              {['adult', 'kids'].map(ag => (
                <label key={ag} className="flex items-center">
                  <input
                    type="radio"
                    name="age_group"
                    value={ag}
                    checked={filters.age_group === ag}
                    onChange={(e) => setFilters({ ...filters, age_group: e.target.value })}
                    className="mr-2"
                  />
                  {ag.charAt(0).toUpperCase() + ag.slice(1)}
                </label>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium mb-2">Size</label>
            <div className="grid grid-cols-3 gap-2">
              {sizes.map(size => (
                <button
                  key={size}
                  onClick={() => setFilters({ ...filters, size: filters.size === size ? '' : size })}
                  className={`px-3 py-1 border rounded ${
                    filters.size === size ? 'bg-primary text-white' : 'hover:bg-surface'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium mb-2">Color</label>
            <div className="space-y-2">
              {colors.map(color => (
                <label key={color} className="flex items-center">
                  <input
                    type="radio"
                    name="color"
                    value={color}
                    checked={filters.color === color}
                    onChange={(e) => setFilters({ ...filters, color: e.target.value })}
                    className="mr-2"
                  />
                  {color}
                </label>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium mb-2">Price Range</label>
            <div className="flex gap-2">
              <input
                type="number"
                placeholder="Min"
                className="w-full border rounded p-1 bg-surface border-border"
                onChange={(e) => setFilters({ ...filters, min_price: e.target.value })}
              />
              <input
                type="number"
                placeholder="Max"
                className="w-full border rounded p-1 bg-surface border-border"
                onChange={(e) => setFilters({ ...filters, max_price: e.target.value })}
              />
            </div>
          </div>

          <button
            onClick={() => setFilters({
              category: '', gender: '', age_group: '', size: '', color: '',
              min_price: '', max_price: '', sort: 'newest'
            })}
            className="w-full bg-surface py-2 rounded hover:bg-border transition"
          >
            Clear Filters
          </button>
        </div>

        {/* Product Grid */}
        <div className="flex-1">
          {/* Sort Dropdown */}
          <div className="flex justify-end mb-4">
            <select
              value={filters.sort}
              onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
              className="p-2 border border-border rounded bg-surface"
            >
              <option value="newest">Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name_asc">Name: A to Z</option>
            </select>
          </div>

          {loading ? (
            <div className="text-center py-12">Loading products...</div>
          ) : products.length === 0 ? (
            <div className="text-center py-12">No products found</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {products.map((product: any) => (
                <ProductCard key={product.product_id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}