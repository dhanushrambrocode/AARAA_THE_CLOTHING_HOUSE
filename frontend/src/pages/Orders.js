import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import Navbar from '@/components/Navbar';
import { orders as ordersApi } from '@/lib/api';

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    loadOrders();
  }, []);
  
  const loadOrders = async () => {
    setLoading(true);
    try {
      const response = await ordersApi.getAll();
      setOrders(response.data);
    } catch (error) {
      console.error('Failed to load orders:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-500',
      confirmed: 'bg-blue-500',
      shipped: 'bg-purple-500',
      delivered: 'bg-green-500',
      cancelled: 'bg-red-500',
    };
    return colors[status] || 'bg-gray-500';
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
          data-testid="orders-title"
        >
          My Orders
        </h1>
        
        {orders.length === 0 ? (
          <div className="text-center py-12" data-testid="no-orders">
            <Package className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground mb-4">No orders yet</p>
            <Link to="/products">
              <button className="bg-primary text-primary-foreground px-6 py-2 rounded-full">Start Shopping</button>
            </Link>
          </div>
        ) : (
          <div className="space-y-4" data-testid="orders-list">
            {orders.map((order) => {
              const orderUrl = '/orders/' + order.order_id;
              const testId = 'order-' + order.order_id;
              return (
                <Link key={order.order_id} to={orderUrl} data-testid={testId}>
                <div className="border border-border p-6 hover:border-primary transition-colors">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Order ID: {order.order_id}</p>
                      <p className="text-sm text-muted-foreground">
                        Placed on {new Date(order.created_at).toLocaleDateString('en-IN', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </p>
                    </div>
                    <Badge className={getStatusColor(order.status) + ' text-white capitalize'}>
                      {order.status}
                    </Badge>
                  </div>
                  
                  <div className="flex gap-4 mb-4">
                    {order.items.slice(0, 3).map((item, index) => (
                      <img
                        key={index}
                        src={item.image || 'https://via.placeholder.com/100'}
                        alt={item.name}
                        className="w-16 h-20 object-cover"
                      />
                    ))}
                    {order.items.length > 3 && (
                      <div className="w-16 h-20 bg-secondary flex items-center justify-center text-sm text-muted-foreground">
                        +{order.items.length - 3}
                      </div>
                    )}
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <p className="text-sm text-muted-foreground">
                      {order.items.length} {order.items.length === 1 ? 'item' : 'items'}
                    </p>
                    <p className="text-lg font-bold">₹{order.final_amount.toLocaleString()}</p>
                  </div>
                </div>
              </Link>
            );
          })}
          </div>
        )}
      </div>
    </div>
  );
}