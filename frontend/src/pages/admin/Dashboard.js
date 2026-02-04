import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, ShoppingCart, Users, DollarSign, Plus, LayoutDashboard, List, Tag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Navbar from '@/components/Navbar';
import { admin } from '@/lib/api';
import { motion } from 'framer-motion';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    loadStats();
  }, []);
  
  const loadStats = async () => {
    setLoading(true);
    try {
      const response = await admin.getDashboardStats();
      setStats(response.data);
    } catch (error) {
      console.error('Failed to load stats:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const statCards = stats ? [
    { label: 'Total Products', value: stats.total_products, icon: Package, color: 'text-blue-600' },
    { label: 'Total Orders', value: stats.total_orders, icon: ShoppingCart, color: 'text-green-600' },
    { label: 'Total Customers', value: stats.total_customers, icon: Users, color: 'text-purple-600' },
    { label: 'Total Revenue', value: '₹' + stats.total_revenue.toLocaleString(), icon: DollarSign, color: 'text-orange-600' },
  ] : [];
  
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
    <div className="min-h-screen bg-secondary">
      <Navbar />
      
      <div className="container mx-auto px-4 md:px-8 max-w-7xl py-12">
        <div className="flex justify-between items-center mb-8">
          <h1 
            className="text-4xl md:text-5xl tracking-tight"
            style={{ fontFamily: 'Playfair Display, serif' }}
            data-testid="admin-dashboard-title"
          >
            Admin Dashboard
          </h1>
        </div>
        
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {statCards.map((stat, index) => {
            const testId = 'stat-card-' + index;
            const iconClass = 'w-8 h-8 ' + stat.color;
            return (
              <motion.div
                key={stat.label}
                className="bg-background p-6 border border-border"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
                data-testid={testId}
              >
                <div className="flex items-center justify-between mb-2">
                  <stat.icon className={iconClass} />
                </div>
                <p className="text-3xl font-bold mb-1">{stat.value}</p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </motion.div>
            );
          })}
        </div>
        
        {/* Quick Actions */}
        <div className="mb-12">
          <h2 className="text-2xl font-medium mb-6" style={{ fontFamily: 'Playfair Display, serif' }}>
            Quick Actions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link to="/admin/products/new">
              <Button className="w-full bg-primary text-primary-foreground hover:bg-primary/90 rounded-full py-6" data-testid="add-product-button">
                <Plus className="w-4 h-4 mr-2" />
                Add New Product
              </Button>
            </Link>
            <Link to="/admin/products">
              <Button variant="outline" className="w-full rounded-full py-6" data-testid="manage-products-button">
                <List className="w-4 h-4 mr-2" />
                Manage Products
              </Button>
            </Link>
            <Link to="/admin/orders">
              <Button variant="outline" className="w-full rounded-full py-6" data-testid="view-orders-button">
                <ShoppingCart className="w-4 h-4 mr-2" />
                View Orders
              </Button>
            </Link>
          </div>
        </div>
        
        {/* Order Status Summary */}
        {stats && (
          <div>
            <h2 className="text-2xl font-medium mb-6" style={{ fontFamily: 'Playfair Display, serif' }}>
              Order Status
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-background p-4 border border-border" data-testid="pending-orders-card">
                <p className="text-2xl font-bold mb-1">{stats.pending_orders}</p>
                <p className="text-sm text-muted-foreground">Pending</p>
              </div>
              <div className="bg-background p-4 border border-border" data-testid="confirmed-orders-card">
                <p className="text-2xl font-bold mb-1">{stats.confirmed_orders}</p>
                <p className="text-sm text-muted-foreground">Confirmed</p>
              </div>
              <div className="bg-background p-4 border border-border" data-testid="shipped-orders-card">
                <p className="text-2xl font-bold mb-1">{stats.shipped_orders}</p>
                <p className="text-sm text-muted-foreground">Shipped</p>
              </div>
              <div className="bg-background p-4 border border-border" data-testid="delivered-orders-card">
                <p className="text-2xl font-bold mb-1">{stats.delivered_orders}</p>
                <p className="text-sm text-muted-foreground">Delivered</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}