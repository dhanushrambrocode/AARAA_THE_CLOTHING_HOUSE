import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Navbar from '@/components/Navbar';
import { products as productsApi, categories as categoriesApi } from '@/lib/api';
import { motion } from 'framer-motion';

export default function Products() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '');
  
  useEffect(() => {
    loadData();
  }, [searchParams]);
  
  const loadData = async () => {
    setLoading(true);
    try {
      const [productsRes, categoriesRes] = await Promise.all([
        productsApi.getAll({
          search: searchParams.get('search'),
          category: searchParams.get('category'),
        }),
        categoriesApi.getAll()
      ]);
      setProducts(productsRes.data);
      setCategories(categoriesRes.data);
    } catch (error) {
      console.error('Failed to load products:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const handleSearch = () => {
    const params = {};
    if (search) params.search = search;
    if (selectedCategory) params.category = selectedCategory;
    setSearchParams(params);
  };
  
  const handleCategoryChange = (value) => {
    setSelectedCategory(value);
    const params = {};
    if (search) params.search = search;
    if (value) params.category = value;
    setSearchParams(params);
  };
  
  return (
    <div className="min-h-screen">
      <Navbar />
      
      <div className="container mx-auto px-4 md:px-8 max-w-7xl py-12">
        {/* Filters */}
        <div className="mb-12">
          <h1 
            className="text-4xl md:text-5xl tracking-tight mb-8"
            style={{ fontFamily: 'Playfair Display, serif' }}
            data-testid="products-page-title"
          >
            All Products
          </h1>
          
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="pl-10 rounded-full"
                data-testid="search-input"
              />
            </div>
            
            <Select value={selectedCategory} onValueChange={handleCategoryChange}>
              <SelectTrigger className="w-full md:w-[200px] rounded-full" data-testid="category-select">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.category_id} value={cat.slug}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Button onClick={handleSearch} className="rounded-full" data-testid="search-button">
              <SlidersHorizontal className="w-4 h-4 mr-2" />
              Filter
            </Button>
          </div>
        </div>
        
        {/* Products Grid */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-12" data-testid="no-products">
            <p className="text-muted-foreground">No products found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-12" data-testid="products-grid">
            {products.map((product) => {
              const productUrl = '/product/' + product.product_id;
              const testId = 'product-card-' + product.product_id;
              return (
                <Link
                  key={product.product_id}
                  to={productUrl}
                  data-testid={testId}
                >
                <motion.div
                  className="group relative overflow-hidden bg-transparent"
                  whileHover={{ y: -8 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="aspect-[3/4] relative mb-4">
                    <img
                      src={product.images[0] || 'https://via.placeholder.com/300x400'}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <h3 className="text-base font-medium mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
                    {product.name}
                  </h3>
                  <div className="flex items-center space-x-2">
                    {product.discount_price ? (
                      <>
                        <span className="text-base font-bold">₹{product.discount_price.toLocaleString()}</span>
                        <span className="text-sm text-muted-foreground line-through">₹{product.price.toLocaleString()}</span>
                      </>
                    ) : (
                      <span className="text-base font-bold">₹{product.price.toLocaleString()}</span>
                    )}
                  </div>
                </motion.div>
              </Link>
            );
          })}
          </div>
        )}
      </div>
    </div>
  );
}