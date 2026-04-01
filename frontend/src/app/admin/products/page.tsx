'use client';
import { useState, useEffect } from 'react';
import api from '@/utils/api';
import toast from 'react-hot-toast';
import Image from 'next/image';

export default function AdminProducts() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    sku: '',
    name: '',
    description: '',
    category_id: '',
    brand_id: '',
    gender: 'unisex',
    variants: [{ size: '', color: '', color_code: '', price: '', sale_price: '', quantity: '', images: [] as File[] }]
  });

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await api.get('/products');
      setProducts(response.data.data.products);
    } catch (error) {
      toast.error('Failed to fetch products');
    } finally {
      setLoading(false);
    }
  };

  const addVariant = () => {
    setFormData({
      ...formData,
      variants: [...formData.variants, { size: '', color: '', color_code: '', price: '', sale_price: '', quantity: '', images: [] }]
    });
  };

  const removeVariant = (index: number) => {
    const newVariants = [...formData.variants];
    newVariants.splice(index, 1);
    setFormData({ ...formData, variants: newVariants });
  };

  const handleVariantChange = (index: number, field: string, value: any) => {
    const newVariants = [...formData.variants];
    newVariants[index] = { ...newVariants[index], [field]: value };
    setFormData({ ...formData, variants: newVariants });
  };

  const handleVariantImageUpload = (index: number, files: FileList) => {
    const newVariants = [...formData.variants];
    newVariants[index].images = [...newVariants[index].images, ...Array.from(files)];
    setFormData({ ...formData, variants: newVariants });
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      // Upload all images from all variants
      const allImages = formData.variants.flatMap(v => v.images);
      let uploadedPaths: string[] = [];
      if (allImages.length > 0) {
        const uploadFormData = new FormData();
        allImages.forEach(file => uploadFormData.append('images', file));
        const uploadRes = await api.post('/upload', uploadFormData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        uploadedPaths = uploadRes.data.data.paths;
      }

      let pathIndex = 0;
      const variantsWithImages = formData.variants.map(variant => ({
        ...variant,
        price: parseFloat(variant.price),
        sale_price: variant.sale_price ? parseFloat(variant.sale_price) : null,
        quantity: parseInt(variant.quantity),
        images: variant.images.map(() => uploadedPaths[pathIndex++]),
      }));

      await api.post('/products', {
        ...formData,
        variants: variantsWithImages,
      });
      toast.success('Product created successfully');
      setShowAddModal(false);
      resetForm();
      fetchProducts();
    } catch (error) {
      console.error(error);
      toast.error('Failed to create product');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const variantsForApi = await Promise.all(formData.variants.map(async variant => {
        let images = variant.images || [];
        let imagePaths = [];

        if (images.length > 0) {
          const uploadFormData = new FormData();
          images.forEach(file => uploadFormData.append('images', file));
          const uploadRes = await api.post('/upload', uploadFormData, {
            headers: { 'Content-Type': 'multipart/form-data' }
          });
          imagePaths = uploadRes.data.data.paths;
        }

        return {
          variant_id: variant.variant_id,
          size: variant.size,
          color: variant.color,
          color_code: variant.color_code,
          price: parseFloat(variant.price),
          sale_price: variant.sale_price ? parseFloat(variant.sale_price) : null,
          quantity: parseInt(variant.quantity),
          images: imagePaths,
        };
      }));

      await api.put(`/products/${editingProduct.product_id}`, {
        ...formData,
        variants: variantsForApi,
      });
      toast.success('Product updated successfully');
      setShowEditModal(false);
      fetchProducts();
    } catch (error) {
      console.error(error);
      toast.error('Failed to update product');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (productId: number) => {
    if (!confirm('Are you sure you want to delete this product? This action cannot be undone.')) return;
    try {
      await api.delete(`/products/${productId}`);
      toast.success('Product deleted');
      fetchProducts();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to delete product');
    }
  };

  const openEditModal = async (product: any) => {
    try {
      const response = await api.get(`/products/${product.product_id}`);
      const fullProduct = response.data.data.product;
      setEditingProduct(fullProduct);
      setFormData({
        sku: fullProduct.sku,
        name: fullProduct.name,
        description: fullProduct.description || '',
        category_id: fullProduct.category_id?.toString() || '',
        brand_id: fullProduct.brand_id?.toString() || '',
        gender: fullProduct.gender,
        variants: fullProduct.variants.map((v: any) => ({
          variant_id: v.variant_id,
          size: v.size,
          color: v.color,
          color_code: v.color_code || '',
          price: v.price.toString(),
          sale_price: v.sale_price ? v.sale_price.toString() : '',
          quantity: v.quantity.toString(),
          images: v.images || [],
        })),
      });
      setShowEditModal(true);
    } catch (error) {
      toast.error('Failed to load product details');
    }
  };

  const resetForm = () => {
    setFormData({
      sku: '',
      name: '',
      description: '',
      category_id: '',
      brand_id: '',
      gender: 'unisex',
      variants: [{ size: '', color: '', color_code: '', price: '', sale_price: '', quantity: '', images: [] }]
    });
  };

  if (loading) return <div className="p-8">Loading...</div>;

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Product Management</h1>
        <button
          onClick={() => {
            resetForm();
            setShowAddModal(true);
          }}
          className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-dark"
        >
          Add New Product
        </button>
      </div>

      {/* Products Table */}
      <div className="bg-surface rounded-lg shadow overflow-hidden border border-border">
        <table className="min-w-full divide-y divide-border">
          <thead className="bg-primary/10">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Image</th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">SKU</th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Price</th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Stock</th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {products.map((product: any) => (
              <tr key={product.product_id}>
                <td className="px-6 py-4 whitespace-nowrap">
                  {product.primary_image && (
                    <Image
                      src={`http://localhost:5000${product.primary_image}`}
                      alt={product.name}
                      width={50}
                      height={50}
                      className="rounded"
                    />
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">{product.sku}</td>
                <td className="px-6 py-4 whitespace-nowrap">{product.name}</td>
                <td className="px-6 py-4 whitespace-nowrap">${product.min_price}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                    product.quantity > 10 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                  }`}>
                    {product.quantity} units
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  <button
                    onClick={() => openEditModal(product)}
                    className="text-primary hover:text-primary-dark mr-3"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(product.product_id)}
                    className="text-accent hover:text-accent/80"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <Modal title="Add New Product" onClose={() => setShowAddModal(false)}>
          <form onSubmit={handleAddSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto p-2">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">SKU</label>
                <input type="text" className="w-full border border-border rounded-md shadow-sm p-2 bg-background" value={formData.sku} onChange={(e) => setFormData({...formData, sku: e.target.value})} required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Name</label>
                <input type="text" className="w-full border border-border rounded-md shadow-sm p-2 bg-background" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} required />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Description</label>
              <textarea rows={3} className="w-full border border-border rounded-md shadow-sm p-2 bg-background" value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Category</label>
                <select className="w-full border border-border rounded-md shadow-sm p-2 bg-background" value={formData.category_id} onChange={(e) => setFormData({...formData, category_id: e.target.value})}>
                  <option value="">Select Category</option>
                  <option value="1">Men</option>
                  <option value="2">Women</option>
                  <option value="3">Kids</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Brand</label>
                <select className="w-full border border-border rounded-md shadow-sm p-2 bg-background" value={formData.brand_id} onChange={(e) => setFormData({...formData, brand_id: e.target.value})}>
                  <option value="">Select Brand</option>
                  <option value="1">Nike</option>
                  <option value="2">Adidas</option>
                  <option value="3">Puma</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Gender</label>
                <select className="w-full border border-border rounded-md shadow-sm p-2 bg-background" value={formData.gender} onChange={(e) => setFormData({...formData, gender: e.target.value})}>
                  <option value="men">Men</option>
                  <option value="women">Women</option>
                  <option value="kids">Kids</option>
                  <option value="unisex">Unisex</option>
                </select>
              </div>
            </div>

            {/* Variants Section */}
            <div>
              <label className="block text-sm font-medium mb-2">Variants</label>
              {formData.variants.map((variant, idx) => (
                <div key={idx} className="border border-border rounded p-4 mb-4">
                  <div className="flex justify-between mb-2">
                    <span className="font-medium">Variant {idx+1}</span>
                    {formData.variants.length > 1 && (
                      <button type="button" onClick={() => removeVariant(idx)} className="text-accent text-sm">Remove</button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <input type="text" placeholder="Size" value={variant.size} onChange={(e) => handleVariantChange(idx, 'size', e.target.value)} className="border border-border rounded p-2 bg-background" required />
                    <input type="text" placeholder="Color" value={variant.color} onChange={(e) => handleVariantChange(idx, 'color', e.target.value)} className="border border-border rounded p-2 bg-background" required />
                  </div>
                  <div className="grid grid-cols-2 gap-4 mt-2">
                    <input type="text" placeholder="Color Code (optional)" value={variant.color_code} onChange={(e) => handleVariantChange(idx, 'color_code', e.target.value)} className="border border-border rounded p-2 bg-background" />
                    <input type="number" placeholder="Price" value={variant.price} onChange={(e) => handleVariantChange(idx, 'price', e.target.value)} className="border border-border rounded p-2 bg-background" required />
                  </div>
                  <div className="grid grid-cols-2 gap-4 mt-2">
                    <input type="number" placeholder="Sale Price (optional)" value={variant.sale_price} onChange={(e) => handleVariantChange(idx, 'sale_price', e.target.value)} className="border border-border rounded p-2 bg-background" />
                    <input type="number" placeholder="Quantity" value={variant.quantity} onChange={(e) => handleVariantChange(idx, 'quantity', e.target.value)} className="border border-border rounded p-2 bg-background" required />
                  </div>
                  <div className="mt-2">
                    <label className="block text-sm">Images (JPG only)</label>
                    <input type="file" accept=".jpg,.jpeg" multiple onChange={(e) => e.target.files && handleVariantImageUpload(idx, e.target.files)} className="border border-border rounded p-2 bg-background w-full" />
                    {variant.images && variant.images.length > 0 && (
                      <div className="mt-2 text-xs text-text/70">
                        {variant.images.map((img, i) => (
                          <span key={i} className="inline-block bg-primary/20 rounded px-2 py-1 mr-1 mb-1">
                            {typeof img === 'string' ? img.split('/').pop() : `${img.name} (to be uploaded)`}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              <button type="button" onClick={addVariant} className="text-primary hover:underline text-sm">+ Add Variant</button>
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 border border-border rounded-md text-text hover:bg-surface">Cancel</button>
              <button type="submit" disabled={submitting} className="px-4 py-2 bg-primary text-white rounded-md hover:bg-primary-dark">
                {submitting ? 'Creating...' : 'Create Product'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit Modal */}
      {showEditModal && (
        <Modal title="Edit Product" onClose={() => setShowEditModal(false)}>
          <form onSubmit={handleEditSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto p-2">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">SKU</label>
                <input type="text" className="w-full border border-border rounded-md shadow-sm p-2 bg-background" value={formData.sku} onChange={(e) => setFormData({...formData, sku: e.target.value})} required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Name</label>
                <input type="text" className="w-full border border-border rounded-md shadow-sm p-2 bg-background" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} required />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Description</label>
              <textarea rows={3} className="w-full border border-border rounded-md shadow-sm p-2 bg-background" value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Category</label>
                <select className="w-full border border-border rounded-md shadow-sm p-2 bg-background" value={formData.category_id} onChange={(e) => setFormData({...formData, category_id: e.target.value})}>
                  <option value="">Select Category</option>
                  <option value="1">Men</option>
                  <option value="2">Women</option>
                  <option value="3">Kids</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Brand</label>
                <select className="w-full border border-border rounded-md shadow-sm p-2 bg-background" value={formData.brand_id} onChange={(e) => setFormData({...formData, brand_id: e.target.value})}>
                  <option value="">Select Brand</option>
                  <option value="1">Nike</option>
                  <option value="2">Adidas</option>
                  <option value="3">Puma</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Gender</label>
                <select className="w-full border border-border rounded-md shadow-sm p-2 bg-background" value={formData.gender} onChange={(e) => setFormData({...formData, gender: e.target.value})}>
                  <option value="men">Men</option>
                  <option value="women">Women</option>
                  <option value="kids">Kids</option>
                  <option value="unisex">Unisex</option>
                </select>
              </div>
            </div>

            {/* Variants Section */}
            <div>
              <label className="block text-sm font-medium mb-2">Variants</label>
              {formData.variants.map((variant, idx) => (
                <div key={idx} className="border border-border rounded p-4 mb-4">
                  <div className="flex justify-between mb-2">
                    <span className="font-medium">Variant {idx+1}</span>
                    {formData.variants.length > 1 && (
                      <button type="button" onClick={() => removeVariant(idx)} className="text-accent text-sm">Remove</button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <input type="text" placeholder="Size" value={variant.size} onChange={(e) => handleVariantChange(idx, 'size', e.target.value)} className="border border-border rounded p-2 bg-background" required />
                    <input type="text" placeholder="Color" value={variant.color} onChange={(e) => handleVariantChange(idx, 'color', e.target.value)} className="border border-border rounded p-2 bg-background" required />
                  </div>
                  <div className="grid grid-cols-2 gap-4 mt-2">
                    <input type="text" placeholder="Color Code (optional)" value={variant.color_code} onChange={(e) => handleVariantChange(idx, 'color_code', e.target.value)} className="border border-border rounded p-2 bg-background" />
                    <input type="number" placeholder="Price" value={variant.price} onChange={(e) => handleVariantChange(idx, 'price', e.target.value)} className="border border-border rounded p-2 bg-background" required />
                  </div>
                  <div className="grid grid-cols-2 gap-4 mt-2">
                    <input type="number" placeholder="Sale Price (optional)" value={variant.sale_price} onChange={(e) => handleVariantChange(idx, 'sale_price', e.target.value)} className="border border-border rounded p-2 bg-background" />
                    <input type="number" placeholder="Quantity" value={variant.quantity} onChange={(e) => handleVariantChange(idx, 'quantity', e.target.value)} className="border border-border rounded p-2 bg-background" required />
                  </div>
                  <div className="mt-2">
                    <label className="block text-sm">Images (JPG only)</label>
                    <input type="file" accept=".jpg,.jpeg" multiple onChange={(e) => e.target.files && handleVariantImageUpload(idx, e.target.files)} className="border border-border rounded p-2 bg-background w-full" />
                    {variant.images && variant.images.length > 0 && (
                      <div className="mt-2 text-xs text-text/70">
                        {variant.images.map((img, i) => (
                          <span key={i} className="inline-block bg-primary/20 rounded px-2 py-1 mr-1 mb-1">
                            {typeof img === 'string' ? img.split('/').pop() : `${img.name} (to be uploaded)`}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              <button type="button" onClick={addVariant} className="text-primary hover:underline text-sm">+ Add Variant</button>
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <button type="button" onClick={() => setShowEditModal(false)} className="px-4 py-2 border border-border rounded-md text-text hover:bg-surface">Cancel</button>
              <button type="submit" disabled={submitting} className="px-4 py-2 bg-primary text-white rounded-md hover:bg-primary-dark">
                {submitting ? 'Updating...' : 'Update Product'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-lg bg-surface">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button onClick={onClose} className="text-text/70 hover:text-text">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}