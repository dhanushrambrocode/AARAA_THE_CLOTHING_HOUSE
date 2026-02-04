import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Navbar from '@/components/Navbar';
import { orders as ordersApi } from '@/lib/api';

function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    const loadOrder = async () => {
      setLoading(true);
      try {
        const response = await ordersApi.getById(id);
        setOrder(response.data);
      } catch (error) {
        console.error('Failed to load order:', error);
        navigate('/orders');
      } finally {
        setLoading(false);
      }
    };
    
    if (id) {
      loadOrder();
    }
  }, [id, navigate]);
  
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
  
  if (!order) return null;
  
  const getStatusBadge = () => {
    const colors = {
      pending: 'bg-yellow-500',
      confirmed: 'bg-blue-500',
      shipped: 'bg-purple-500',
      delivered: 'bg-green-500',
      cancelled: 'bg-red-500',
    };
    const colorClass = colors[order.status] || 'bg-gray-500';
    return colorClass + ' text-white capitalize px-3 py-1 rounded text-sm';
  };
  
  return (
    <div className="min-h-screen">
      <Navbar />
      
      <div className="container mx-auto px-4 md:px-8 max-w-7xl py-12">
        <button
          onClick={() => navigate('/orders')}
          className="mb-6 flex items-center text-sm hover:underline"
          data-testid="back-to-orders-button"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Orders
        </button>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div>
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h1 
                    className="text-3xl md:text-4xl tracking-tight mb-2"
                    style={{ fontFamily: 'Playfair Display, serif' }}
                    data-testid="order-detail-title"
                  >
                    Order Details
                  </h1>
                  <p className="text-sm text-muted-foreground">Order ID: {order.order_id}</p>
                  <p className="text-sm text-muted-foreground">
                    Placed on {new Date(order.created_at).toLocaleDateString()}
                  </p>
                </div>
                <span className={getStatusBadge()} data-testid="order-status-badge">
                  {order.status}
                </span>
              </div>
            </div>
            
            <div>
              <h2 className="text-xl font-medium mb-4" style={{ fontFamily: 'Playfair Display, serif' }}>
                Order Items
              </h2>
              <div className="space-y-3">
                {order.items.map((item, idx) => (
                  <div key={idx} className="flex gap-4 p-4 border border-border">
                    <img
                      src={item.image || 'https://via.placeholder.com/100'}
                      alt={item.name}
                      className="w-20 h-24 object-cover"
                    />
                    <div className="flex-1">
                      <h3 className="text-base font-medium mb-1">{item.name}</h3>
                      <p className="text-sm text-muted-foreground mb-1">
                        Size: {item.size} | Color: {item.color}
                      </p>
                      <p className="text-sm">Quantity: {item.quantity}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">₹{(item.price * item.quantity).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            <div>
              <h2 className="text-xl font-medium mb-4" style={{ fontFamily: 'Playfair Display, serif' }}>
                Delivery Address
              </h2>
              <div className="border border-border p-4">
                <p className="font-medium">{order.address.name}</p>
                <p className="text-sm text-muted-foreground">{order.address.phone}</p>
                <p className="text-sm mt-2">
                  {order.address.address_line1}
                  {order.address.address_line2 && ', ' + order.address.address_line2}
                  , {order.address.city}, {order.address.state} - {order.address.pincode}
                </p>
              </div>
            </div>
          </div>
          
          <div className="lg:col-span-1">
            <div className="border border-border p-6">
              <h3 className="text-xl font-medium mb-4" style={{ fontFamily: 'Playfair Display, serif' }}>
                Order Summary
              </h3>
              
              <div className="space-y-2 mb-4">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>₹{order.total_amount.toLocaleString()}</span>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Discount</span>
                    <span>-₹{order.discount.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span>Free</span>
                </div>
                <div className="border-t border-border pt-2 mt-2">
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total</span>
                    <span data-testid="order-final-amount">₹{order.final_amount.toLocaleString()}</span>
                  </div>
                </div>
              </div>
              
              <div className="text-sm text-muted-foreground">
                <p>Payment ID: {order.razorpay_payment_id || 'Pending'}</p>
                <p className="mt-1">Razorpay Order: {order.razorpay_order_id}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default OrderDetail;
