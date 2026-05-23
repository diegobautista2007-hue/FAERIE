import React, { useState, useEffect } from 'react';
import { Product, AppView } from './types';
import { INITIAL_PRODUCTS } from './data';
import StoreFront from './components/StoreFront';
import LoginScreen from './components/LoginScreen';
import AdminDashboard from './components/AdminDashboard';
import AdminEditor from './components/AdminEditor';

const PRODUCTS_STORAGE_KEY = 'faerie_enchanted_products';
const LIKES_STORAGE_KEY = 'faerie_enchanted_likes';
const ADMIN_LOGIN_KEY = 'faerie_admin_authenticated';

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [likedProductIds, setLikedProductIds] = useState<string[]>([]);
  const [view, setView] = useState<AppView>('store');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);

  // 1. Mount initialization
  useEffect(() => {
    // Products seed or load
    const savedProducts = localStorage.getItem(PRODUCTS_STORAGE_KEY);
    if (savedProducts) {
      try {
        setProducts(JSON.parse(savedProducts));
      } catch (e) {
        setProducts(INITIAL_PRODUCTS);
      }
    } else {
      setProducts(INITIAL_PRODUCTS);
      localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(INITIAL_PRODUCTS));
    }

    // Likes sync
    const savedLikes = localStorage.getItem(LIKES_STORAGE_KEY);
    if (savedLikes) {
      try {
        setLikedProductIds(JSON.parse(savedLikes));
      } catch (e) {}
    }

    // Authentication session tracker
    const authSession = localStorage.getItem(ADMIN_LOGIN_KEY);
    if (authSession === 'true') {
      setIsAdminLoggedIn(true);
    }
  }, []);

  // 2. Persist products to LocalStorage on updates
  const saveProductsToStorage = (updatedProducts: Product[]) => {
    setProducts(updatedProducts);
    localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(updatedProducts));
  };

  // 3. Like bookmark toggle operations
  const handleToggleLike = (id: string) => {
    setLikedProductIds(prev => {
      const updated = prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id];
      localStorage.setItem(LIKES_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  // 4. Login flow handler
  const handleLoginSuccess = () => {
    setIsAdminLoggedIn(true);
    localStorage.setItem(ADMIN_LOGIN_KEY, 'true');
    setView('admin_dashboard');
  };

  // 5. Logout handler
  const handleLogout = () => {
    setIsAdminLoggedIn(false);
    localStorage.removeItem(ADMIN_LOGIN_KEY);
    setView('store');
  };

  // 6. Navigation handlers
  const handleAddProductClick = () => {
    setEditingProduct(null); // creation mode
    setView('admin_editor');
  };

  const handleEditProductClick = (product: Product) => {
    setEditingProduct(product); // edit mode
    setView('admin_editor');
  };

  // 7. Delete catalog operation
  const handleDeleteProduct = (id: string) => {
    const updated = products.filter(p => p.id !== id);
    saveProductsToStorage(updated);
    
    // Clean up associated likes if any
    setLikedProductIds(prev => {
      const updatedLikes = prev.filter(item => item !== id);
      localStorage.setItem(LIKES_STORAGE_KEY, JSON.stringify(updatedLikes));
      return updatedLikes;
    });
  };

  // 8. Editor Save (Create or Update Product)
  const handleSaveProduct = (updatedProduct: Product) => {
    let result: Product[];
    
    if (editingProduct) {
      // Update existing item
      result = products.map(p => p.id === updatedProduct.id ? updatedProduct : p);
    } else {
      // Create new custom item
      result = [updatedProduct, ...products];
    }

    saveProductsToStorage(result);
    setView('admin_dashboard');
    setEditingProduct(null);
  };

  const handleCancelEditor = () => {
    setView('admin_dashboard');
    setEditingProduct(null);
  };

  return (
    <div className="bg-background text-on-background min-h-screen">
      {view === 'store' && (
        <StoreFront
          products={products}
          likedProductIds={likedProductIds}
          onToggleLike={handleToggleLike}
          onAdminAccess={() => {
            if (isAdminLoggedIn) {
              setView('admin_dashboard');
            } else {
              setView('login');
            }
          }}
          isAdminLoggedIn={isAdminLoggedIn}
        />
      )}

      {view === 'login' && (
        <LoginScreen
          onLoginSuccess={handleLoginSuccess}
          onBack={() => setView('store')}
        />
      )}

      {view === 'admin_dashboard' && (
        <AdminDashboard
          products={products}
          onAddProduct={handleAddProductClick}
          onEditProduct={handleEditProductClick}
          onDeleteProduct={handleDeleteProduct}
          onLogout={handleLogout}
          onGoToStorefront={() => setView('store')}
        />
      )}

      {view === 'admin_editor' && (
        <AdminEditor
          product={editingProduct}
          onSave={handleSaveProduct}
          onCancel={handleCancelEditor}
        />
      )}
    </div>
  );
}
