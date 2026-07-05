import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { productsService } from '../services/products';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { 
  Package, 
  Plus, 
  Search, 
  Edit3, 
  Trash2, 
  FolderPlus,
  X,
  AlertTriangle,
  Upload
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Zod schemas for validation
const productSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  sku: z.string().min(2, 'SKU must be at least 2 characters'),
  barcode: z.string().optional().or(z.literal('')),
  description: z.string().optional().or(z.literal('')),
  image_url: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  price: z.preprocess((val) => Number(val), z.number().gt(0, 'Price must be greater than 0')),
  cost_price: z.preprocess((val) => Number(val), z.number().min(0, 'Cost price must be positive')),
  stock: z.preprocess((val) => Number(val), z.number().int().min(0, 'Stock must be positive')),
  low_stock_threshold: z.preprocess((val) => Number(val), z.number().int().min(0, 'Threshold must be positive')),
  category_id: z.string().nullable().or(z.literal('')),
  is_active: z.boolean().default(true),
});

const categorySchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  description: z.string().optional().or(z.literal('')),
});

type ProductFormType = z.infer<typeof productSchema>;
type CategoryFormType = z.infer<typeof categorySchema>;

const Products: React.FC = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'products' | 'categories'>('products');
  
  // Search / Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  
  // Modals
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<any | null>(null);
  
  const [imageSource, setImageSource] = useState<'link' | 'upload'>('link');
  const [uploading, setUploading] = useState(false);

  // Queries
  const { data: products, isLoading: productsLoading } = useQuery({
    queryKey: ['products', searchTerm, filterCategory],
    queryFn: () => productsService.getProducts({ query: searchTerm, category_id: filterCategory }),
  });

  const { data: categories, isLoading: categoriesLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: productsService.getCategories,
  });

  // Forms Setup
  const { register: registerP, handleSubmit: handleSubmitP, reset: resetP, setValue: setValueP, watch: watchP, formState: { errors: errorsP } } = useForm<ProductFormType>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      is_active: true,
      name: '',
      sku: '',
      barcode: '',
      description: '',
      image_url: '',
      price: 0,
      cost_price: 0,
      stock: 0,
      low_stock_threshold: 10,
      category_id: ''
    }
  });

  const { register: registerC, handleSubmit: handleSubmitC, reset: resetC, setValue: setValueC, formState: { errors: errorsC } } = useForm<CategoryFormType>({
    resolver: zodResolver(categorySchema),
  });

  // Product Mutations
  const createProductMutation = useMutation({
    mutationFn: productsService.createProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setProductModalOpen(false);
      resetP();
    },
    onError: (err: any) => alert(err.response?.data?.detail || 'Creation failed')
  });

  const updateProductMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => productsService.updateProduct(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setProductModalOpen(false);
      setSelectedProduct(null);
      resetP();
    },
    onError: (err: any) => alert(err.response?.data?.detail || 'Update failed')
  });

  const deleteProductMutation = useMutation({
    mutationFn: productsService.deleteProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
    onError: (err: any) => alert(err.response?.data?.detail || 'Deletion failed')
  });

  // Category Mutations
  const createCategoryMutation = useMutation({
    mutationFn: productsService.createCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setCategoryModalOpen(false);
      resetC();
    },
    onError: (err: any) => alert(err.response?.data?.detail || 'Category creation failed')
  });

  const updateCategoryMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => productsService.updateCategory(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setCategoryModalOpen(false);
      setSelectedCategory(null);
      resetC();
    },
    onError: (err: any) => alert(err.response?.data?.detail || 'Category update failed')
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: productsService.deleteCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
    onError: (err: any) => alert(err.response?.data?.detail || 'Category delete failed')
  });

  // Dialog actions
  const openAddProduct = () => {
    setSelectedProduct(null);
    resetP();
    setImageSource('link');
    setProductModalOpen(true);
  };

  const openEditProduct = (prod: any) => {
    setSelectedProduct(prod);
    setValueP('name', prod.name);
    setValueP('sku', prod.sku);
    setValueP('barcode', prod.barcode || '');
    setValueP('description', prod.description || '');
    setValueP('image_url', prod.image_url || '');
    setValueP('price', prod.price);
    setValueP('cost_price', prod.cost_price);
    setValueP('stock', prod.stock);
    setValueP('low_stock_threshold', prod.low_stock_threshold);
    setValueP('category_id', prod.category_id || '');
    setValueP('is_active', prod.is_active);
    setImageSource(prod.image_url && prod.image_url.startsWith('http://localhost:8000') ? 'upload' : 'link');
    setProductModalOpen(true);
  };

  const openAddCategory = () => {
    setSelectedCategory(null);
    resetC();
    setCategoryModalOpen(true);
  };

  const openEditCategory = (cat: any) => {
    setSelectedCategory(cat);
    setValueC('name', cat.name);
    setValueC('description', cat.description || '');
    setCategoryModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];
    
    setUploading(true);
    try {
      const res = await productsService.uploadProductImage(file);
      setValueP('image_url', res.url);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Image upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleProductSubmit = (data: ProductFormType) => {
    const formattedData = {
      ...data,
      category_id: data.category_id === '' ? null : data.category_id,
    };
    if (selectedProduct) {
      updateProductMutation.mutate({ id: selectedProduct.id, data: formattedData });
    } else {
      createProductMutation.mutate(formattedData);
    }
  };

  const handleCategorySubmit = (data: CategoryFormType) => {
    if (selectedCategory) {
      updateCategoryMutation.mutate({ id: selectedCategory.id, data });
    } else {
      createCategoryMutation.mutate(data);
    }
  };

  const handleDeleteProduct = (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete product "${name}"?`)) {
      deleteProductMutation.mutate(id);
    }
  };

  const handleDeleteCategory = (id: string, name: string) => {
    if (confirm(`Deleting category "${name}" will remove this category grouping from related products. Proceed?`)) {
      deleteCategoryMutation.mutate(id);
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  };

  return (
    <div className="space-y-6">
      {/* Header controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        {/* Tab togglers */}
        <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 text-sm">
          <button
            onClick={() => setActiveTab('products')}
            className={`flex items-center space-x-1.5 rounded-lg px-4 py-2 font-medium transition-all cursor-pointer ${
              activeTab === 'products' ? 'bg-white text-primary-500 shadow-sm' : 'text-slate-500'
            }`}
          >
            <Package className="h-4 w-4" />
            <span>Product Catalog</span>
          </button>
          <button
            onClick={() => setActiveTab('categories')}
            className={`flex items-center space-x-1.5 rounded-lg px-4 py-2 font-medium transition-all cursor-pointer ${
              activeTab === 'categories' ? 'bg-white text-primary-500 shadow-sm' : 'text-slate-500'
            }`}
          >
            <FolderPlus className="h-4 w-4" />
            <span>Categories</span>
          </button>
        </div>

        {/* Add buttons */}
        <div>
          {activeTab === 'products' ? (
            <button
              onClick={openAddProduct}
              className="flex items-center space-x-1.5 rounded-xl bg-primary-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary-500/20 hover:bg-primary-600 transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add Product</span>
            </button>
          ) : (
            <button
              onClick={openAddCategory}
              className="flex items-center space-x-1.5 rounded-xl bg-primary-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary-500/20 hover:bg-primary-600 transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add Category</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content Listings */}
      {activeTab === 'products' ? (
        <div className="glass rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4">
          {/* Filters Bar */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search products by SKU, name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 focus:border-primary-500 rounded-xl py-2 pl-10 pr-4 text-sm outline-none"
              />
            </div>
            
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="bg-slate-50 border border-slate-200 focus:border-primary-500 rounded-xl px-4 py-2 text-sm text-slate-500 outline-none"
            >
              <option value="">All Categories</option>
              {categories?.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Products Table */}
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full border-collapse text-left text-sm text-slate-500">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3.5">SKU / Code</th>
                  <th className="px-6 py-3.5">Product Name</th>
                  <th className="px-6 py-3.5">Category</th>
                  <th className="px-6 py-3.5">Buying Price</th>
                  <th className="px-6 py-3.5">Retail Price</th>
                  <th className="px-6 py-3.5">Stock</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {productsLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      {Array.from({ length: 8 }).map((_, j) => (
                        <td key={j} className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-16"></div></td>
                      ))}
                    </tr>
                  ))
                ) : products && products.length > 0 ? (
                  products.map((p) => {
                    const isLowStock = p.stock <= p.low_stock_threshold;
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 font-semibold text-slate-800">{p.sku}</td>
                        <td className="px-6 py-4 max-w-xs font-medium text-slate-700">
                          <div className="flex items-center space-x-3">
                            <div className="h-10 w-10 rounded-lg bg-slate-50 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                              {p.image_url ? (
                                <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />
                              ) : (
                                <Package className="h-5 w-5 text-slate-400" />
                              )}
                            </div>
                            <span className="truncate">{p.name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">{p.category?.name || <span className="text-slate-400">Uncategorized</span>}</td>
                        <td className="px-6 py-4">{formatCurrency(p.cost_price)}</td>
                        <td className="px-6 py-4 font-semibold text-slate-800">{formatCurrency(p.price)}</td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center space-x-1 font-bold ${isLowStock ? 'text-amber-600' : 'text-slate-700'}`}>
                            <span>{p.stock}</span>
                            {isLowStock && <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                            p.is_active 
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                              : 'bg-slate-150 text-slate-500 border border-slate-200'
                          }`}>
                            {p.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right space-x-2 shrink-0">
                          <button onClick={() => openEditProduct(p)} className="p-1.5 text-slate-400 hover:text-primary-500 hover:bg-slate-50 rounded-lg transition-all">
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button onClick={() => handleDeleteProduct(p.id, p.name)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-slate-50 rounded-lg transition-all">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={8} className="px-6 py-10 text-center text-slate-400 font-medium">No products matching filters.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Categories Tab */
        <div className="glass rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4">
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full border-collapse text-left text-sm text-slate-500">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3.5">Category Name</th>
                  <th className="px-6 py-3.5">Description</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {categoriesLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-1/3"></div></td>
                      <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-2/3"></div></td>
                      <td className="px-6 py-4 text-right"><div className="h-4 bg-slate-200 rounded w-8 ml-auto"></div></td>
                    </tr>
                  ))
                ) : categories && categories.length > 0 ? (
                  categories.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4 font-semibold text-slate-800">{c.name}</td>
                      <td className="px-6 py-4 text-slate-400 max-w-sm truncate">{c.description || 'No description provided'}</td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <button onClick={() => openEditCategory(c)} className="p-1.5 text-slate-400 hover:text-primary-500 hover:bg-slate-50 rounded-lg">
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button onClick={() => handleDeleteCategory(c.id, c.name)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-slate-50 rounded-lg">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3} className="px-6 py-10 text-center text-slate-400 font-medium">No categories created yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Product Form Modal */}
      <AnimatePresence>
        {productModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl w-full max-w-lg p-6 border border-slate-200 shadow-2xl relative max-h-[90vh] overflow-y-auto"
            >
              <button 
                onClick={() => setProductModalOpen(false)}
                className="absolute right-4 top-4 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>

              <h3 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">
                {selectedProduct ? 'Update Product' : 'Create New Product'}
              </h3>

              <form onSubmit={handleSubmitP(handleProductSubmit)} className="space-y-4 my-4 text-xs">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-500 uppercase mb-1">Product Name</label>
                    <input type="text" {...registerP('name')} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" />
                    {errorsP.name && <p className="text-red-400 mt-1">{errorsP.name.message}</p>}
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-500 uppercase mb-1">SKU Code</label>
                    <input type="text" {...registerP('sku')} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" />
                    {errorsP.sku && <p className="text-red-400 mt-1">{errorsP.sku.message}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-500 uppercase mb-1">Barcode</label>
                    <input type="text" {...registerP('barcode')} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" placeholder="Optional" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-500 uppercase mb-1">Category</label>
                    <select {...registerP('category_id')} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm">
                      <option value="">None</option>
                      {categories?.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-500 uppercase mb-1">Retail Price</label>
                    <input type="number" step="0.01" {...registerP('price')} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" />
                    {errorsP.price && <p className="text-red-400 mt-1">{errorsP.price.message}</p>}
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-500 uppercase mb-1">Buying Price</label>
                    <input type="number" step="0.01" {...registerP('cost_price')} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" />
                    {errorsP.cost_price && <p className="text-red-400 mt-1">{errorsP.cost_price.message}</p>}
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-500 uppercase mb-1">Stock</label>
                    <input type="number" {...registerP('stock')} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" />
                    {errorsP.stock && <p className="text-red-400 mt-1">{errorsP.stock.message}</p>}
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-500 uppercase mb-1">Low Warning</label>
                    <input type="number" {...registerP('low_stock_threshold')} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-500 uppercase mb-1">Description</label>
                  <textarea {...registerP('description')} rows={2} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" />
                </div>

                <div>
                  <label className="block font-semibold text-slate-500 uppercase mb-1.5">Product Image</label>
                  
                  {/* Tab Selector */}
                  <div className="flex bg-slate-100 p-1 rounded-xl mb-3">
                    <button
                      type="button"
                      onClick={() => setImageSource('link')}
                      className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                        imageSource === 'link' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Image URL Link
                    </button>
                    <button
                      type="button"
                      onClick={() => setImageSource('upload')}
                      className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                        imageSource === 'upload' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Browse from PC
                    </button>
                  </div>

                  {imageSource === 'link' ? (
                    <div>
                      <input 
                        type="text" 
                        {...registerP('image_url')} 
                        placeholder="e.g. https://images.unsplash.com/photo-..." 
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" 
                      />
                      {errorsP.image_url && <p className="text-red-400 mt-1 text-[11px]">{errorsP.image_url.message}</p>}
                    </div>
                  ) : (
                    <div className="border border-dashed border-slate-200 hover:border-primary-400 bg-slate-50/50 hover:bg-slate-50 transition-colors rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer relative group h-28">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                        disabled={uploading}
                      />
                      {uploading ? (
                        <div className="flex flex-col items-center space-y-2">
                          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-500"></div>
                          <p className="text-[10px] text-slate-500 font-semibold">Uploading image...</p>
                        </div>
                      ) : watchP('image_url') ? (
                        <div className="flex items-center space-x-3 w-full justify-center">
                          <img src={watchP('image_url')} className="h-14 w-14 object-cover rounded-lg border border-slate-200 shadow-sm shrink-0" alt="Preview" />
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-slate-700 truncate max-w-[180px]">Uploaded successfully</p>
                            <p className="text-[10px] text-primary-500 font-semibold group-hover:underline">Click/drag to replace</p>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center space-y-1 text-slate-400">
                          <Upload className="h-5 w-5 text-slate-400" />
                          <p className="text-[10px] font-bold">Click or drag image file here</p>
                          <p className="text-[9px] text-slate-400">Supports PNG, JPG, GIF up to 5MB</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center space-x-2 pt-2">
                  <input type="checkbox" id="is_active" {...registerP('is_active')} className="h-4 w-4 rounded border-slate-300 text-primary-500" />
                  <label htmlFor="is_active" className="font-semibold text-slate-700 select-none">Active in catalog</label>
                </div>

                <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setProductModalOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 font-semibold text-slate-500 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-primary-500 px-5 py-2.5 font-semibold text-white shadow-lg hover:bg-primary-600 cursor-pointer"
                  >
                    {selectedProduct ? 'Update Product' : 'Add Product'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Category Form Modal */}
      <AnimatePresence>
        {categoryModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl w-full max-w-md p-6 border border-slate-200 shadow-2xl relative"
            >
              <button 
                onClick={() => setCategoryModalOpen(false)}
                className="absolute right-4 top-4 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>

              <h3 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">
                {selectedCategory ? 'Update Category' : 'Create New Category'}
              </h3>

              <form onSubmit={handleSubmitC(handleCategorySubmit)} className="space-y-4 my-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-500 uppercase mb-1">Category Name</label>
                  <input type="text" {...registerC('name')} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" />
                  {errorsC.name && <p className="text-red-400 mt-1">{errorsC.name.message}</p>}
                </div>

                <div>
                  <label className="block font-semibold text-slate-500 uppercase mb-1">Description</label>
                  <textarea {...registerC('description')} rows={3} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" />
                </div>

                <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setCategoryModalOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 font-semibold text-slate-500 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-primary-500 px-5 py-2.5 font-semibold text-white shadow-lg hover:bg-primary-600 cursor-pointer"
                  >
                    {selectedCategory ? 'Update Category' : 'Add Category'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Products;
