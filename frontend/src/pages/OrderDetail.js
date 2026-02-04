import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '@/components/Navbar';

function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  useEffect(() => {
    // Temporary redirect to orders list
    // Will be replaced with full order detail view
    setTimeout(() => {
      navigate('/orders');
    }, 2000);
  }, [id, navigate]);
  
  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="container mx-auto px-4 py-12 text-center">
        <h1 className="text-2xl mb-4" style={{ fontFamily: 'Playfair Display, serif' }}>
          Order Details
        </h1>
        <p className="text-muted-foreground mb-4">Loading order {id}...</p>
        <p className="text-sm text-muted-foreground">Redirecting to orders page...</p>
      </div>
    </div>
  );
}

export default OrderDetail;
