import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Navbar from '@/components/Navbar';
import { cart as cartApi } from '@/lib/api';
import { toast } from 'sonner';

export default function Cart() {
  const navigate = useNavigate();
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    loadCart();
  }, []);
  
  const loadCart = async () => {
    setLoading(true);
    try {
      const response = await cartApi.get();
      setCartItems(response.data.items);
    } catch (error) {
      console.error('Failed to load cart:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const updateQuantity = async (item, newQuantity) => {
    if (newQuantity < 1) return;
    
    try {
      await cartApi.update({
        product_id: item.product_id,
        quantity: newQuantity,
        size: item.size,
        color: item.color,
      });
      await loadCart();
      toast.success('Cart updated');
    } catch (error) {
      toast.error('Failed to update cart');
    }
  };
  
  const removeItem = async (item) => {
    try {
      await cartApi.remove(item.product_id, item.size, item.color);
      await loadCart();
      toast.success('Item removed');
    } catch (error) {
      toast.error('Failed to remove item');
    }
  };
  
  const calculateTotal = () => {
    return cartItems.reduce((sum, item) => {
      const price = item.product.discount_price || item.product.price;
      return sum + (price * item.quantity);
    }, 0);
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
          data-testid="cart-title"
        >
          Shopping Cart
        </h1>
        
        {cartItems.length === 0 ? (
          <div className="text-center py-12" data-testid="empty-cart">
            <p className="text-muted-foreground mb-4">Your cart is empty</p>
            <Link to="/products">
              <Button className="rounded-full" data-testid="continue-shopping-button">Continue Shopping</Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              {cartItems.map((item, index) => {
                const price = item.product.discount_price || item.product.price;
                const itemKey = item.product_id + '-' + item.size + '-' + item.color;
                const testId = 'cart-item-' + index;
                return (
                  <div
                    key={itemKey}
                    className="flex gap-4 p-4 border border-border"
                    data-testid={testId}
                  >
                    <img
                      src={item.product.images[0] || 'https://via.placeholder.com/150'}
                      alt={item.product.name}
                      className="w-24 h-32 object-cover"
                    />
                    <div className="flex-1">
                      <h3 className="text-lg font-medium mb-1">{item.product.name}</h3>
                      <p className="text-sm text-muted-foreground mb-2">
                        Size: {item.size} | Color: {item.color}
                      </p>
                      <p className="text-base font-bold">₹{price.toLocaleString()}</p>
                      
                      <div className="flex items-center space-x-2 mt-4">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => updateQuantity(item, item.quantity - 1)}
                          data-testid={"'decrease-quantity-' + index}"}
                        >
                          <Minus className="w-4 h-4" />
                        </Button>
                        <span className="w-12 text-center" data-testid={"'item-quantity-' + index}"}>{item.quantity}</span>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => updateQuantity(item, item.quantity + 1)}
                          data-testid={"'increase-quantity-' + index}"}
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    <div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeItem(item)}
                        data-testid={"'remove-item-' + index}"}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
            
            <div className="lg:col-span-1">
              <div className="border border-border p-6">
                <h3 className="text-xl font-medium mb-4" style={{ fontFamily: 'Playfair Display, serif' }}>
                  Order Summary
                </h3>
                
                <div className="space-y-2 mb-6">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>₹{calculateTotal().toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span>Free</span>
                  </div>
                  <div className="border-t border-border pt-2 mt-2">
                    <div className="flex justify-between text-lg font-bold">
                      <span>Total</span>
                      <span data-testid="cart-total">₹{calculateTotal().toLocaleString()}</span>
                    </div>
                  </div>
                </div>
                
                <Button
                  onClick={() => navigate('/checkout')}
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90 rounded-full py-6"
                  data-testid="proceed-checkout-button"
                >
                  Proceed to Checkout
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}