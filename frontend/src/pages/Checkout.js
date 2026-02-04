import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import Navbar from '@/components/Navbar';
import { cart as cartApi, addresses as addressesApi, orders as ordersApi } from '@/lib/api';
import { toast } from 'sonner';
import { useRazorpay, RazorpayOrderOptions } from 'react-razorpay';

export default function Checkout() {
  const navigate = useNavigate();
  const { Razorpay } = useRazorpay();
  const [cartItems, setCartItems] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newAddress, setNewAddress] = useState({
    name: '',
    phone: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    pincode: '',
    is_default: false,
  });
  
  useEffect(() => {
    loadData();
  }, []);
  
  const loadData = async () => {
    setLoading(true);
    try {
      const [cartRes, addressesRes] = await Promise.all([
        cartApi.get(),
        addressesApi.getAll(),
      ]);
      setCartItems(cartRes.data.items);
      setAddresses(addressesRes.data);
      const defaultAddr = addressesRes.data.find(a => a.is_default);
      setSelectedAddress(defaultAddr || addressesRes.data[0] || null);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const calculateTotal = () => {
    return cartItems.reduce((sum, item) => {
      const price = item.product.discount_price || item.product.price;
      return sum + (price * item.quantity);
    }, 0);
  };
  
  const handleAddAddress = async () => {
    try {
      await addressesApi.create(newAddress);
      await loadData();
      setDialogOpen(false);
      setNewAddress({
        name: '',
        phone: '',
        address_line1: '',
        address_line2: '',
        city: '',
        state: '',
        pincode: '',
        is_default: false,
      });
      toast.success('Address added');
    } catch (error) {
      toast.error('Failed to add address');
    }
  };
  
  const handlePlaceOrder = async () => {
    if (!selectedAddress) {
      toast.error('Please select a delivery address');
      return;
    }
    
    if (cartItems.length === 0) {
      toast.error('Your cart is empty');
      return;
    }
    
    try {
      const items = cartItems.map(item => ({
        product_id: item.product_id,
        quantity: item.quantity,
        size: item.size,
        color: item.color,
      }));
      
      const orderResponse = await ordersApi.create({
        address_id: selectedAddress.address_id,
        items,
      });
      
      const options = {
        key: orderResponse.data.key_id,
        amount: orderResponse.data.amount * 100,
        currency: orderResponse.data.currency,
        order_id: orderResponse.data.razorpay_order_id,
        name: 'AARAA',
        description: 'Order Payment',
        handler: async (response) => {
          try {
            await ordersApi.verify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            toast.success('Order placed successfully!');
            navigate('/orders');
          } catch (error) {
            toast.error('Payment verification failed');
          }
        },
        prefill: {
          name: selectedAddress.name,
          contact: selectedAddress.phone,
        },
        theme: {
          color: '#1A1A1A',
        },
      };
      
      const rzp = new Razorpay(options);
      rzp.open();
    } catch (error) {
      console.error('Order creation failed:', error);
      toast.error('Failed to create order');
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
          data-testid="checkout-title"
        >
          Checkout
        </h1>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {/* Delivery Address */}
            <div>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-medium" style={{ fontFamily: 'Playfair Display, serif' }}>
                  Delivery Address
                </h2>
                <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm" className="rounded-full" data-testid="add-address-button">
                      <Plus className="w-4 h-4 mr-2" />
                      Add New
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add New Address</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label>Name</Label>
                        <Input
                          value={newAddress.name}
                          onChange={(e) => setNewAddress({...newAddress, name: e.target.value})}
                          data-testid="address-name-input"
                        />
                      </div>
                      <div>
                        <Label>Phone</Label>
                        <Input
                          value={newAddress.phone}
                          onChange={(e) => setNewAddress({...newAddress, phone: e.target.value})}
                          data-testid="address-phone-input"
                        />
                      </div>
                      <div>
                        <Label>Address Line 1</Label>
                        <Input
                          value={newAddress.address_line1}
                          onChange={(e) => setNewAddress({...newAddress, address_line1: e.target.value})}
                          data-testid="address-line1-input"
                        />
                      </div>
                      <div>
                        <Label>Address Line 2</Label>
                        <Input
                          value={newAddress.address_line2}
                          onChange={(e) => setNewAddress({...newAddress, address_line2: e.target.value})}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>City</Label>
                          <Input
                            value={newAddress.city}
                            onChange={(e) => setNewAddress({...newAddress, city: e.target.value})}
                            data-testid="address-city-input"
                          />
                        </div>
                        <div>
                          <Label>State</Label>
                          <Input
                            value={newAddress.state}
                            onChange={(e) => setNewAddress({...newAddress, state: e.target.value})}
                            data-testid="address-state-input"
                          />
                        </div>
                      </div>
                      <div>
                        <Label>Pincode</Label>
                        <Input
                          value={newAddress.pincode}
                          onChange={(e) => setNewAddress({...newAddress, pincode: e.target.value})}
                          data-testid="address-pincode-input"
                        />
                      </div>
                      <Button onClick={handleAddAddress} className="w-full rounded-full" data-testid="save-address-button">
                        Save Address
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
              
              {addresses.length === 0 ? (
                <p className="text-muted-foreground" data-testid="no-addresses">No addresses found. Please add a delivery address.</p>
              ) : (
                <div className="space-y-3">
                  {addresses.map((address) => {
                    const isSelected = selectedAddress?.address_id === address.address_id;
                    const buttonClass = 'w-full text-left p-4 border-2 rounded transition-colors ' + 
                      (isSelected ? 'border-primary bg-secondary' : 'border-border hover:border-primary/50');
                    const testId = 'address-' + address.address_id;
                    const addressLine2 = address.address_line2 ? address.address_line2 + ', ' : '';
                    
                    return (
                      <button
                        key={address.address_id}
                        onClick={() => setSelectedAddress(address)}
                        className={buttonClass}
                        data-testid={testId}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-medium">{address.name}</p>
                            <p className="text-sm text-muted-foreground">{address.phone}</p>
                            <p className="text-sm mt-2">
                              {address.address_line1}, {addressLine2}
                              {address.city}, {address.state} - {address.pincode}
                            </p>
                          </div>
                          {isSelected && (
                            <Check className="w-5 h-5 text-primary" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            
            {/* Order Items */}
            <div>
              <h2 className="text-xl font-medium mb-4" style={{ fontFamily: 'Playfair Display, serif' }}>
                Order Items
              </h2>
              <div className="space-y-3">
                {cartItems.map((item, index) => {
                  const price = item.product.discount_price || item.product.price;
                  const itemKey = item.product_id + '-' + item.size + '-' + item.color;
                  const testId = 'checkout-item-' + index;
                  return (
                    <div key={itemKey} className="flex gap-4 p-4 border border-border" data-testid={testId}>
                      <img
                        src={item.product.images[0] || 'https://via.placeholder.com/100'}
                        alt={item.product.name}
                        className="w-20 h-24 object-cover"
                      />
                      <div className="flex-1">
                        <h3 className="text-base font-medium mb-1">{item.product.name}</h3>
                        <p className="text-sm text-muted-foreground mb-1">
                          Size: {item.size} | Color: {item.color}
                        </p>
                        <p className="text-sm">Quantity: {item.quantity}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">₹{(price * item.quantity).toLocaleString()}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          
          <div className="lg:col-span-1">
            <div className="border border-border p-6 sticky top-24">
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
                    <span data-testid="checkout-total">₹{calculateTotal().toLocaleString()}</span>
                  </div>
                </div>
              </div>
              
              <Button
                onClick={handlePlaceOrder}
                disabled={!selectedAddress || cartItems.length === 0}
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90 rounded-full py-6"
                data-testid="place-order-button"
              >
                Place Order
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}