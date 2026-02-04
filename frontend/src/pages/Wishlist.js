import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Navbar from '@/components/Navbar';
import { wishlist as wishlistApi } from '@/lib/api';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

export default function Wishlist() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    loadWishlist();
  }, []);
  
  const loadWishlist = async () => {
    setLoading(true);
    try {
      const response = await wishlistApi.get();
      setProducts(response.data.products);
    } catch (error) {
      console.error('Failed to load wishlist:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const removeFromWishlist = async (productId) => {
    try {
      await wishlistApi.toggle(productId);
      await loadWishlist();
      toast.success('Removed from wishlist');
    } catch (error) {
      toast.error('Failed to remove from wishlist');
    }
  };
  
  if (loading) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="container mx-auto px-4 py-12 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
        </div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen">
      <Navbar />
      
      <div className="container mx-auto px-4 md:px-8 max-w-7xl py-12">
        <h1 
          className="text-4xl md:text-5xl tracking-tight mb-8"
          style={{ fontFamily: 'Playfair Display, serif' }}
          data-testid="wishlist-title"
        >
          My Wishlist
        </h1>
        
        {products.length === 0 ? (
          <div className="text-center py-12" data-testid="empty-wishlist">
            <p className="text-muted-foreground mb-4">Your wishlist is empty</p>
            <Link to="/products">
              <Button className="rounded-full" data-testid="continue-shopping-button">Continue Shopping</Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-12" data-testid="wishlist-grid">
            {products.map((product) => {
              const productUrl = '/product/' + product.product_id;
              const testId = 'wishlist-item-' + product.product_id;
              const removeTestId = 'remove-wishlist-' + product.product_id;
              return (
                <div key={product.product_id} className="relative" data-testid={testId}>
                  <Link to={productUrl}>
                  <motion.div
                    className="group overflow-hidden bg-transparent"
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
                    <h3 className="text-base font-medium mb-2">{product.name}</h3>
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
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeFromWishlist(product.product_id)}
                  className="absolute top-2 right-2 rounded-full bg-white"
                  data-testid={"'remove-wishlist-' + product.product_id'}
                >
                  <Trash2 className="w-4 h-4 text-destructive" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}