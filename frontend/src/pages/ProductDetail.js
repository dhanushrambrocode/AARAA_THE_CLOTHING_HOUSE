import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Heart, ShoppingCart, Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Navbar from '@/components/Navbar';
import { products as productsApi, cart, wishlist } from '@/lib/api';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  
  useEffect(() => {
    loadProduct();
  }, [id]);
  
  const loadProduct = async () => {
    setLoading(true);
    try {
      const response = await productsApi.getById(id);
      setProduct(response.data);
      if (response.data.sizes.length > 0) setSelectedSize(response.data.sizes[0]);
      if (response.data.colors.length > 0) setSelectedColor(response.data.colors[0]);
    } catch (error) {
      console.error('Failed to load product:', error);
      toast.error('Product not found');
      navigate('/products');
    } finally {
      setLoading(false);
    }
  };
  
  const handleAddToCart = async () => {
    if (!selectedSize || !selectedColor) {
      toast.error('Please select size and color');
      return;
    }
    
    try {
      await cart.add({
        product_id: product.product_id,
        quantity,
        size: selectedSize,
        color: selectedColor,
      });
      toast.success('Added to cart');
    } catch (error) {
      if (error.response?.status === 401) {
        toast.error('Please login to add items to cart');
        // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
        const redirectUrl = window.location.origin + '/';
        window.location.href = 'https://auth.emergentagent.com/?redirect=' + encodeURIComponent(redirectUrl);
      } else {
        toast.error('Failed to add to cart');
      }
    }
  };
  
  const handleToggleWishlist = async () => {
    try {
      const response = await wishlist.toggle(product.product_id);
      toast.success(response.data.message);
    } catch (error) {
      if (error.response?.status === 401) {
        toast.error('Please login to add items to wishlist');
      } else {
        toast.error('Failed to update wishlist');
      }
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
  
  if (!product) return null;
  
  const price = product.discount_price || product.price;
  
  return (
    <div className="min-h-screen">
      <Navbar />
      
      <div className="container mx-auto px-4 md:px-8 max-w-7xl py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Images */}
          <div>
            <motion.div
              className="aspect-[3/4] mb-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4 }}
            >
              <img
                src={product.images[selectedImage] || 'https://via.placeholder.com/600x800'}
                alt={product.name}
                className="w-full h-full object-cover"
                data-testid="product-main-image"
              />
            </motion.div>
            
            {product.images.length > 1 && (
              <div className="grid grid-cols-4 gap-4">
                {product.images.map((image, index) => {
                  const borderClass = selectedImage === index ? 'border-primary' : 'border-transparent';
                  const altText = product.name + ' ' + (index + 1);
                  const testId = 'product-thumbnail-' + index;
                  return (
                    <button
                      key={index}
                      onClick={() => setSelectedImage(index)}
                      className={'aspect-square border-2 ' + borderClass}
                      data-testid={testId}
                    >
                      <img src={image} alt={altText} className="w-full h-full object-cover" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          
          {/* Details */}
          <div>
            <h1 
              className="text-4xl md:text-5xl tracking-tight mb-4"
              style={{ fontFamily: 'Playfair Display, serif' }}
              data-testid="product-name"
            >
              {product.name}
            </h1>
            
            <div className="flex items-center space-x-4 mb-6">
              {product.discount_price ? (
                <>
                  <span className="text-3xl font-bold" data-testid="product-price">₹{product.discount_price.toLocaleString()}</span>
                  <span className="text-xl text-muted-foreground line-through">₹{product.price.toLocaleString()}</span>
                  <span className="bg-accent text-accent-foreground px-3 py-1 rounded-full text-sm">
                    {Math.round(((product.price - product.discount_price) / product.price) * 100)}% OFF
                  </span>
                </>
              ) : (
                <span className="text-3xl font-bold" data-testid="product-price">₹{product.price.toLocaleString()}</span>
              )}
            </div>
            
            <p className="text-base leading-relaxed text-muted-foreground mb-8" data-testid="product-description">
              {product.description}
            </p>
            
            {/* Size Selection */}
            {product.sizes.length > 0 && (
              <div className="mb-6">
                <label className="text-sm uppercase tracking-widest mb-2 block">Size</label>
                <Select value={selectedSize} onValueChange={setSelectedSize}>
                  <SelectTrigger className="w-full" data-testid="size-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {product.sizes.map((size) => (
                      <SelectItem key={size} value={size}>{size}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            
            {/* Color Selection */}
            {product.colors.length > 0 && (
              <div className="mb-6">
                <label className="text-sm uppercase tracking-widest mb-2 block">Color</label>
                <div className="flex gap-2">
                  {product.colors.map((color) => {
                    const borderClass = selectedColor === color ? 'border-primary' : 'border-border';
                    const testId = 'color-' + color;
                    return (
                      <button
                        key={color}
                        onClick={() => setSelectedColor(color)}
                        className={'px-4 py-2 border-2 rounded-full text-sm ' + borderClass}
                        data-testid={testId}
                      >
                        {color}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            
            {/* Quantity */}
            <div className="mb-8">
              <label className="text-sm uppercase tracking-widest mb-2 block">Quantity</label>
              <div className="flex items-center space-x-4">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  data-testid="decrease-quantity"
                >
                  <Minus className="w-4 h-4" />
                </Button>
                <span className="text-lg font-medium w-12 text-center" data-testid="quantity-value">{quantity}</span>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                  data-testid="increase-quantity"
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              <p className="text-sm text-muted-foreground mt-2">{product.stock} items in stock</p>
            </div>
            
            {/* Actions */}
            <div className="flex gap-4">
              <Button
                onClick={handleAddToCart}
                className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90 rounded-full px-8 py-6"
                data-testid="add-to-cart-button"
              >
                <ShoppingCart className="w-4 h-4 mr-2" />
                Add to Cart
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={handleToggleWishlist}
                className="rounded-full w-12 h-12"
                data-testid="wishlist-toggle-button"
              >
                <Heart className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}