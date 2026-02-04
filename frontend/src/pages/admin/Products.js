import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit, Trash2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Navbar from '@/components/Navbar';
import { products as productsApi } from '@/lib/api';
import { toast } from 'sonner';

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    loadProducts();
  }, []);
  
  const loadProducts = async () => {
    setLoading(true);
    try {
      const response = await productsApi.getAll();
      setProducts(response.data);
    } catch (error) {
      console.error('Failed to load products:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const handleDelete = async (productId) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    
    try {
      await productsApi.delete(productId);
      await loadProducts();
      toast.success('Product deleted');
    } catch (error) {
      toast.error('Failed to delete product');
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
    <div className="min-h-screen bg-secondary">
      <Navbar />
      
      <div className="container mx-auto px-4 md:px-8 max-w-7xl py-12">
        <Link to="/admin/dashboard">
          <Button variant="ghost" className="mb-6" data-testid="back-to-dashboard">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
        </Link>
        
        <div className="flex justify-between items-center mb-8">
          <h1 
            className="text-4xl md:text-5xl tracking-tight"
            style={{ fontFamily: 'Playfair Display, serif' }}
            data-testid="admin-products-title"
          >
            Manage Products
          </h1>
          <Link to="/admin/products/new">
            <Button className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-full" data-testid="add-new-product">
              <Plus className="w-4 h-4 mr-2" />
              Add New Product
            </Button>
          </Link>
        </div>
        
        <div className="bg-background border border-border">
          <table className="w-full" data-testid="products-table">
            <thead className="border-b border-border">
              <tr>
                <th className="text-left p-4">Image</th>
                <th className="text-left p-4">Name</th>
                <th className="text-left p-4">Price</th>
                <th className="text-left p-4">Stock</th>
                <th className="text-left p-4">Featured</th>
                <th className="text-right p-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.product_id} className="border-b border-border" data-testid={"'product-row-' + product.product_id}"}>
                  <td className="p-4">
                    <img
                      src={product.images[0] || 'https://via.placeholder.com/80'}
                      alt={product.name}
                      className="w-16 h-20 object-cover"
                    />
                  </td>
                  <td className="p-4">
                    <p className="font-medium">{product.name}</p>
                    <p className="text-sm text-muted-foreground">{product.product_id}</p>
                  </td>
                  <td className="p-4">
                    {product.discount_price ? (
                      <>
                        <p className="font-medium">₹{product.discount_price.toLocaleString()}</p>
                        <p className="text-sm text-muted-foreground line-through">₹{product.price.toLocaleString()}</p>
                      </>
                    ) : (
                      <p className="font-medium">₹{product.price.toLocaleString()}</p>
                    )}
                  </td>
                  <td className="p-4">
                    <Badge variant={product.stock > 10 ? 'default' : 'destructive'}>
                      {product.stock} units
                    </Badge>
                  </td>
                  <td className="p-4">
                    {product.featured ? (
                      <Badge className="bg-green-500">Featured</Badge>
                    ) : (
                      <Badge variant="outline">Not Featured</Badge>
                    )}
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex justify-end gap-2">
                      <Link to={'/admin/products/edit/' + product.product_id + '"}>
                        <Button variant="outline" size="sm" data-testid={"'edit-' + product.product_id}"}>
                          <Edit className="w-4 h-4" />
                        </Button>
                      </Link>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(product.product_id)}
                        data-testid={"'delete-' + product.product_id'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}