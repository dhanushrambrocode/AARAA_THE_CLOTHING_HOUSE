import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Navbar from '@/components/Navbar';
import { useState, useEffect } from 'react';
import { products as productsApi, categories as categoriesApi } from '@/lib/api';

export default function Home() {
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  
  useEffect(() => {
    loadData();
  }, []);
  
  const loadData = async () => {
    try {
      const [productsRes, categoriesRes] = await Promise.all([
        productsApi.getAll({ featured: true }),
        categoriesApi.getAll()
      ]);
      setFeaturedProducts(productsRes.data.slice(0, 4));
      setCategories(categoriesRes.data);
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  };
  
  return (
    <div className="min-h-screen">
      <Navbar />
      
      {/* Hero Section */}
      <section className="relative py-20 md:py-32 overflow-hidden">
        <div className="container mx-auto px-4 md:px-8 max-w-7xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <motion.div
              className="lg:col-span-5"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <h1 
                className="text-5xl md:text-6xl tracking-tight leading-tight mb-6"
                style={{ fontFamily: 'Playfair Display, serif' }}
                data-testid="hero-title"
              >
                Timeless Elegance,
                <br />Modern Style
              </h1>
              <p className="text-lg leading-relaxed text-muted-foreground mb-8" data-testid="hero-subtitle">
                Discover curated collections that blend classic sophistication with contemporary design.
              </p>
              <Link to="/products">
                <Button 
                  className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-full px-8 py-6 text-sm uppercase tracking-widest"
                  data-testid="shop-now-button"
                >
                  Shop Now <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </Link>
            </motion.div>
            
            <motion.div
              className="lg:col-span-7"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <img
                src="https://images.unsplash.com/photo-1762395271659-9465152c7e72?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjY2NjV8MHwxfHNlYXJjaHwxfHxtaW5pbWFsaXN0JTIwZmFzaGlvbiUyMG1vZGVsJTIwc3R1ZGlvfGVufDB8fHx8MTc3MDE4OTc4OHww&ixlib=rb-4.1.0&q=85"
                alt="Fashion Model"
                className="w-full h-auto rounded-none"
                data-testid="hero-image"
              />
            </motion.div>
          </div>
        </div>
      </section>
      
      {/* Categories Section */}
      <section className="py-20 md:py-32 bg-secondary">
        <div className="container mx-auto px-4 md:px-8 max-w-7xl">
          <div className="text-center mb-12">
            <h2 
              className="text-4xl md:text-5xl tracking-tight mb-4"
              style={{ fontFamily: 'Playfair Display, serif' }}
              data-testid="categories-title"
            >
              Shop by Category
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground" data-testid="categories-subtitle">
              Explore our carefully curated collections
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {categories.map((category) => {
              const categoryUrl = '/products?category=' + category.slug;
              const testId = 'category-' + category.slug;
              return (
                <Link
                  key={category.category_id}
                  to={categoryUrl}
                  data-testid={testId}
                >
                <motion.div
                  className="relative overflow-hidden group cursor-pointer"
                  whileHover={{ scale: 1.02 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="aspect-[4/5] relative">
                    <img
                      src={category.image_url || 'https://via.placeholder.com/400x500'}
                      alt={category.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-colors duration-300" />
                  </div>
                  <div className="absolute inset-0 flex items-end p-8">
                    <h3 
                      className="text-white text-2xl md:text-3xl tracking-normal"
                      style={{ fontFamily: 'Playfair Display, serif' }}
                    >
                      {category.name}
                    </h3>
                  </div>
                </motion.div>
              </Link>
            );
          })}
          </div>
        </div>
      </section>
      
      {/* Featured Products Section */}
      <section className="py-20 md:py-32">
        <div className="container mx-auto px-4 md:px-8 max-w-7xl">
          <div className="text-center mb-12">
            <h2 
              className="text-4xl md:text-5xl tracking-tight mb-4"
              style={{ fontFamily: 'Playfair Display, serif' }}
              data-testid="featured-title"
            >
              Featured Products
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground" data-testid="featured-subtitle">
              Handpicked pieces for the season
            </p>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-12">
            {featuredProducts.map((product) => {
              const productUrl = '/product/' + product.product_id;
              const testId = 'featured-product-' + product.product_id;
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
          
          <div className="text-center mt-12">
            <Link to="/products">
              <Button 
                variant="secondary"
                className="bg-transparent border border-primary text-primary hover:bg-primary hover:text-primary-foreground rounded-full px-8 py-6 text-sm uppercase tracking-widest"
                data-testid="view-all-button"
              >
                View All Products
              </Button>
            </Link>
          </div>
        </div>
      </section>
      
      {/* Footer */}
      <footer className="border-t border-border py-12">
        <div className="container mx-auto px-4 md:px-8 max-w-7xl">
          <div className="text-center">
            <h3 
              className="text-2xl mb-2"
              style={{ fontFamily: 'Playfair Display, serif' }}
            >
              AARAA
            </h3>
            <p className="text-sm text-muted-foreground">The Clothing House</p>
            <p className="text-xs text-muted-foreground mt-4">© 2026 AARAA. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}