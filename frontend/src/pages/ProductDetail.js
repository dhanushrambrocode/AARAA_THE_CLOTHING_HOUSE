import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '@/components/Navbar';

function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  useEffect(() => {
    // Temporary redirect to products page
    setTimeout(() => {
      navigate('/products');
    }, 2000);
  }, [id, navigate]);
  
  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="container mx-auto px-4 py-12 text-center">
        <h1 className="text-2xl mb-4" style={{ fontFamily: 'Playfair Display, serif' }}>
          Product Details
        </h1>
        <p className="text-muted-foreground mb-4">Loading product {id}...</p>
        <p className="text-sm text-muted-foreground">Redirecting to products page...</p>
      </div>
    </div>
  );
}

export default ProductDetail;
