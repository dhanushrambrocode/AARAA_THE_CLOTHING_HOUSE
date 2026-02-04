import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import Navbar from '@/components/Navbar';
import { products as productsApi, categories as categoriesApi, admin, uploadToCloudinary } from '@/lib/api';
import { toast } from 'sonner';

export default function AdminProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    discount_price: '',
    sizes: [],
    colors: [],
    stock: '',
    category_id: '',
    images: [],
    featured: false,
  });
  const [sizeInput, setSizeInput] = useState('');
  const [colorInput, setColorInput] = useState('');
  
  useEffect(() => {
    loadCategories();
    if (isEdit) {
      loadProduct();
    }
  }, [id]);
  
  const loadCategories = async () => {
    try {
      const response = await categoriesApi.getAll();
      setCategories(response.data);
    } catch (error) {
      console.error('Failed to load categories:', error);
    }
  };
  
  const loadProduct = async () => {
    setLoading(true);
    try {
      const response = await productsApi.getById(id);
      const product = response.data;
      setFormData({
        name: product.name,
        description: product.description,
        price: product.price.toString(),
        discount_price: product.discount_price ? product.discount_price.toString() : '',
        sizes: product.sizes,
        colors: product.colors,
        stock: product.stock.toString(),
        category_id: product.category_id,
        images: product.images,
        featured: product.featured,
      });
    } catch (error) {
      console.error('Failed to load product:', error);
      toast.error('Product not found');
      navigate('/admin/products');
    } finally {
      setLoading(false);
    }
  };
  
  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    
    setUploading(true);
    try {
      const uploadedUrls = [];
      
      for (const file of files) {
        const signatureResponse = await admin.getCloudinarySignature('image', 'aaraa/products');
        const signature = signatureResponse.data;
        const uploadResponse = await uploadToCloudinary(file, signature);
        uploadedUrls.push(uploadResponse.secure_url);
      }
      
      setFormData(prev => {
        const newImages = prev.images.concat(uploadedUrls);
        return Object.assign({}, prev, { images: newImages });
      });
      toast.success('Images uploaded');
    } catch (error) {
      console.error('Image upload failed:', error);
      toast.error('Failed to upload images');
    } finally {
      setUploading(false);
    }
  };
  
  const handleRemoveImage = (index) => {
    setFormData(prev => {
      const newImages = prev.images.filter((_, i) => i !== index);
      return Object.assign({}, prev, { images: newImages });
    });
  };
  
  const handleAddSize = () => {
    if (sizeInput && !formData.sizes.includes(sizeInput)) {
      setFormData(prev => {
        const newSizes = prev.sizes.concat([sizeInput]);
        return Object.assign({}, prev, { sizes: newSizes });
      });
      setSizeInput('');
    }
  };
  
  const handleRemoveSize = (size) => {
    setFormData(prev => {
      const newSizes = prev.sizes.filter(s => s !== size);
      return Object.assign({}, prev, { sizes: newSizes });
    });
  };
  
  const handleAddColor = () => {
    if (colorInput && !formData.colors.includes(colorInput)) {
      setFormData(prev => {
        const newColors = prev.colors.concat([colorInput]);
        return Object.assign({}, prev, { colors: newColors });
      });
      setColorInput('');
    }
  };
  
  const handleRemoveColor = (color) => {
    setFormData(prev => {
      const newColors = prev.colors.filter(c => c !== color);
      return Object.assign({}, prev, { colors: newColors });
    });
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name || !formData.price || !formData.category_id || formData.images.length === 0) {
      toast.error('Please fill all required fields');
      return;
    }
    
    setLoading(true);
    try {
      const data = {
        ...formData,
        price: parseFloat(formData.price),
        discount_price: formData.discount_price ? parseFloat(formData.discount_price) : null,
        stock: parseInt(formData.stock),
      };
      
      if (isEdit) {
        await productsApi.update(id, data);
        toast.success('Product updated');
      } else {
        await productsApi.create(data);
        toast.success('Product created');
      }
      
      navigate('/admin/products');
    } catch (error) {
      console.error('Failed to save product:', error);
      toast.error('Failed to save product');
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div className="min-h-screen bg-secondary">
      <Navbar />
      
      <div className="container mx-auto px-4 md:px-8 max-w-4xl py-12">
        <Link to="/admin/products">
          <Button variant="ghost" className="mb-6" data-testid="back-to-products">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Products
          </Button>
        </Link>
        
        <h1 
          className="text-4xl md:text-5xl tracking-tight mb-8"
          style={{ fontFamily: 'Playfair Display, serif' }}
          data-testid="product-form-title"
        >
          {isEdit ? 'Edit Product' : 'Add New Product'}
        </h1>
        
        <form onSubmit={handleSubmit} className="bg-background border border-border p-8 space-y-6">
          <div>
            <Label>Product Name *</Label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              placeholder="Enter product name"
              required
              data-testid="product-name-input"
            />
          </div>
          
          <div>
            <Label>Description *</Label>
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              placeholder="Enter product description"
              rows={4}
              required
              data-testid="product-description-input"
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Price (₹) *</Label>
              <Input
                type="number"
                value={formData.price}
                onChange={(e) => setFormData({...formData, price: e.target.value})}
                placeholder="0.00"
                required
                data-testid="product-price-input"
              />
            </div>
            <div>
              <Label>Discount Price (₹)</Label>
              <Input
                type="number"
                value={formData.discount_price}
                onChange={(e) => setFormData({...formData, discount_price: e.target.value})}
                placeholder="0.00"
                data-testid="product-discount-input"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Stock *</Label>
              <Input
                type="number"
                value={formData.stock}
                onChange={(e) => setFormData({...formData, stock: e.target.value})}
                placeholder="0"
                required
                data-testid="product-stock-input"
              />
            </div>
            <div>
              <Label>Category *</Label>
              <Select value={formData.category_id} onValueChange={(value) => setFormData({...formData, category_id: value})}>
                <SelectTrigger data-testid="product-category-select">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.category_id} value={cat.category_id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div>
            <Label>Sizes</Label>
            <div className="flex gap-2 mb-2">
              <Input
                value={sizeInput}
                onChange={(e) => setSizeInput(e.target.value)}
                placeholder="Enter size (e.g., S, M, L)"
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddSize())}
                data-testid="size-input"
              />
              <Button type="button" onClick={handleAddSize} data-testid="add-size-button">Add</Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {formData.sizes.map((size) => (
                <Button
                  key={size}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleRemoveSize(size)}
                  data-testid={"'size-tag-' + size}"}
                >
                  {size} <X className="w-3 h-3 ml-1" />
                </Button>
              ))}
            </div>
          </div>
          
          <div>
            <Label>Colors</Label>
            <div className="flex gap-2 mb-2">
              <Input
                value={colorInput}
                onChange={(e) => setColorInput(e.target.value)}
                placeholder="Enter color (e.g., Black, White)"
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddColor())}
                data-testid="color-input"
              />
              <Button type="button" onClick={handleAddColor} data-testid="add-color-button">Add</Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {formData.colors.map((color) => (
                <Button
                  key={color}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleRemoveColor(color)}
                  data-testid={"'color-tag-' + color}"}
                >
                  {color} <X className="w-3 h-3 ml-1" />
                </Button>
              ))}
            </div>
          </div>
          
          <div>
            <Label>Product Images *</Label>
            <div className="border-2 border-dashed border-border p-8 text-center">
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageUpload}
                className="hidden"
                id="image-upload"
                data-testid="image-upload-input"
              />
              <label htmlFor="image-upload" className="cursor-pointer">
                <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  {uploading ? 'Uploading...' : 'Click to upload images'}
                </p>
              </label>
            </div>
            
            {formData.images.length > 0 && (
              <div className="grid grid-cols-4 gap-4 mt-4">
                {formData.images.map((image, index) => (
                  <div key={index} className="relative group" data-testid={"'uploaded-image-' + index}"}>
                    <img src={image} alt={`Product ${index + 1}"} className="w-full h-32 object-cover" />
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(index)}
                      className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      data-testid={"'remove-image-' + index}"}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <div className="flex items-center space-x-2">
            <Checkbox
              id="featured"
              checked={formData.featured}
              onCheckedChange={(checked) => setFormData({...formData, featured: checked})}
              data-testid="featured-checkbox"
            />
            <Label htmlFor="featured" className="cursor-pointer">
              Mark as featured product
            </Label>
          </div>
          
          <div className="flex gap-4">
            <Button
              type="submit"
              disabled={loading || uploading}
              className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90 rounded-full py-6"
              data-testid="submit-product-button"
            >
              {loading ? 'Saving...' : isEdit ? 'Update Product' : 'Create Product'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/admin/products')}
              className="flex-1 rounded-full py-6"
              data-testid="cancel-button"
            >
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}