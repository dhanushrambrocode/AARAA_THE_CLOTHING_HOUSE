import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Plus, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import Navbar from '@/components/Navbar';
import { categories as categoriesApi, admin, uploadToCloudinary } from '@/lib/api';
import { toast } from 'sonner';

export default function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    image_url: '',
  });
  
  useEffect(() => {
    loadCategories();
  }, []);
  
  const loadCategories = async () => {
    setLoading(true);
    try {
      const response = await categoriesApi.getAll();
      setCategories(response.data);
    } catch (error) {
      console.error('Failed to load categories:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setUploading(true);
    try {
      const signatureResponse = await admin.getCloudinarySignature('image', 'aaraa/categories');
      const signature = signatureResponse.data;
      const uploadResponse = await uploadToCloudinary(file, signature);
      setFormData(prev => ({
        ...prev,
        image_url: uploadResponse.secure_url
      }));
      toast.success('Image uploaded');
    } catch (error) {
      console.error('Image upload failed:', error);
      toast.error('Failed to upload image');
    } finally {
      setUploading(false);
    }
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name || !formData.slug) {
      toast.error('Please fill all required fields');
      return;
    }
    
    try {
      await categoriesApi.create(formData);
      await loadCategories();
      setDialogOpen(false);
      setFormData({ name: '', slug: '', description: '', image_url: '' });
      toast.success('Category created');
    } catch (error) {
      toast.error('Failed to create category');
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
            data-testid="admin-categories-title"
          >
            Manage Categories
          </h1>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-full" data-testid="add-category-button">
                <Plus className="w-4 h-4 mr-2" />
                Add New Category
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Category</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label>Category Name *</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    placeholder="Enter category name"
                    required
                    data-testid="category-name-input"
                  />
                </div>
                <div>
                  <Label>Slug *</Label>
                  <Input
                    value={formData.slug}
                    onChange={(e) => setFormData({...formData, slug: e.target.value.toLowerCase().replace(/\s+/g, '-')})}
                    placeholder="category-slug"
                    required
                    data-testid="category-slug-input"
                  />
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    placeholder="Enter category description"
                    rows={3}
                    data-testid="category-description-input"
                  />
                </div>
                <div>
                  <Label>Category Image</Label>
                  <div className="border-2 border-dashed border-border p-4 text-center">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                      id="category-image-upload"
                      data-testid="category-image-upload"
                    />
                    <label htmlFor="category-image-upload" className="cursor-pointer">
                      <Upload className="w-6 h-6 mx-auto mb-2 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">
                        {uploading ? 'Uploading...' : formData.image_url ? 'Change image' : 'Upload image'}
                      </p>
                    </label>
                  </div>
                  {formData.image_url && (
                    <img src={formData.image_url} alt="Category" className="w-full h-32 object-cover mt-2" />
                  )}
                </div>
                <Button type="submit" className="w-full rounded-full" data-testid="save-category-button">
                  Create Category
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6" data-testid="categories-grid">
          {categories.map((category) => (
            <div key={category.category_id} className="bg-background border border-border p-6" data-testid={"'category-card-' + category.slug}"}>
              {category.image_url && (
                <img
                  src={category.image_url}
                  alt={category.name}
                  className="w-full h-48 object-cover mb-4"
                />
              )}
              <h3 className="text-xl font-medium mb-2" style={{ fontFamily: 'Playfair Display, serif' }}>
                {category.name}
              </h3>
              <p className="text-sm text-muted-foreground mb-2">Slug: {category.slug}</p>
              {category.description && (
                <p className="text-sm text-muted-foreground">{category.description}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}