import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Heart, User, Menu, X, LogOut, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { auth, cart as cartApi } from '@/lib/api';
import { toast } from 'sonner';

export default function Navbar() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [cartCount, setCartCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  useEffect(() => {
    checkAuth();
    loadCart();
  }, []);
  
  const checkAuth = async () => {
    try {
      const response = await auth.getMe();
      setUser(response.data);
    } catch (error) {
      setUser(null);
    }
  };
  
  const loadCart = async () => {
    try {
      const response = await cartApi.get();
      const totalItems = response.data.items.reduce((sum, item) => sum + item.quantity, 0);
      setCartCount(totalItems);
    } catch (error) {
      setCartCount(0);
    }
  };
  
  const handleLogin = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + '/';
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };
  
  const handleLogout = async () => {
    try {
      await auth.logout();
      setUser(null);
      toast.success('Logged out successfully');
      navigate('/');
    } catch (error) {
      toast.error('Logout failed');
    }
  };
  
  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4 md:px-8 max-w-7xl">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center space-x-2" data-testid="logo-link">
            <span className="text-2xl font-bold tracking-tight" style={{ fontFamily: 'Playfair Display, serif' }}>AARAA</span>
          </Link>
          
          <div className="hidden md:flex items-center space-x-8">
            <Link to="/products" className="text-sm font-medium transition-colors hover:text-primary/80" data-testid="products-nav-link">Products</Link>
            <Link to="/products?category=women" className="text-sm font-medium transition-colors hover:text-primary/80" data-testid="women-nav-link">Women</Link>
            <Link to="/products?category=men" className="text-sm font-medium transition-colors hover:text-primary/80" data-testid="men-nav-link">Men</Link>
            <Link to="/products?category=accessories" className="text-sm font-medium transition-colors hover:text-primary/80" data-testid="accessories-nav-link">Accessories</Link>
          </div>
          
          <div className="flex items-center space-x-4">
            {user && (
              <>
                <Link to="/wishlist" className="relative" data-testid="wishlist-icon">
                  <Heart className="w-5 h-5" />
                </Link>
                <Link to="/cart" className="relative" data-testid="cart-icon">
                  <ShoppingCart className="w-5 h-5" />
                  {cartCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-primary text-primary-foreground text-xs rounded-full w-5 h-5 flex items-center justify-center" data-testid="cart-count">
                      {cartCount}
                    </span>
                  )}
                </Link>
              </>
            )}
            
            {user ? (
              <div className="flex items-center space-x-2">
                {user.role === 'admin' && (
                  <Link to="/admin/dashboard" data-testid="admin-dashboard-link">
                    <Button variant="ghost" size="sm">
                      <Package className="w-4 h-4 mr-2" />
                      Admin
                    </Button>
                  </Link>
                )}
                <Link to="/profile" data-testid="profile-link">
                  <Button variant="ghost" size="sm">
                    <User className="w-4 h-4 mr-2" />
                    Profile
                  </Button>
                </Link>
                <Button variant="ghost" size="sm" onClick={handleLogout} data-testid="logout-button">
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </Button>
              </div>
            ) : (
              <Button onClick={handleLogin} className="rounded-full px-6" data-testid="login-button">Login</Button>
            )}
            
            <button
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              data-testid="mobile-menu-button"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
        
        {mobileMenuOpen && (
          <div className="md:hidden py-4 space-y-3" data-testid="mobile-menu">
            <Link to="/products" className="block text-sm font-medium" onClick={() => setMobileMenuOpen(false)}>Products</Link>
            <Link to="/products?category=women" className="block text-sm font-medium" onClick={() => setMobileMenuOpen(false)}>Women</Link>
            <Link to="/products?category=men" className="block text-sm font-medium" onClick={() => setMobileMenuOpen(false)}>Men</Link>
            <Link to="/products?category=accessories" className="block text-sm font-medium" onClick={() => setMobileMenuOpen(false)}>Accessories</Link>
          </div>
        )}
      </div>
    </nav>
  );
}