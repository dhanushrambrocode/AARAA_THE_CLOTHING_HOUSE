import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { auth } from '@/lib/api';
import { toast } from 'sonner';

export default function AdminRoute({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [isAuthenticated, setIsAuthenticated] = useState(location.state?.user ? true : null);
  const [isAdmin, setIsAdmin] = useState(location.state?.user?.role === 'admin');
  
  useEffect(() => {
    if (location.state?.user) return;
    
    const checkAuth = async () => {
      try {
        const response = await auth.getMe();
        if (response.data.role !== 'admin') {
          toast.error('Admin access required');
          navigate('/');
          return;
        }
        setIsAuthenticated(true);
        setIsAdmin(true);
      } catch (error) {
        setIsAuthenticated(false);
        // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
        const redirectUrl = window.location.origin + '/admin/dashboard';
        window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
      }
    };
    
    checkAuth();
  }, [location.state, navigate]);
  
  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }
  
  return isAuthenticated && isAdmin ? children : null;
}