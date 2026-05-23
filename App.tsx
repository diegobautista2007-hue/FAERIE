import React, { useState, useEffect } from 'react';
import { Product, AppView } from './types';
import { INITIAL_PRODUCTS } from './data';
import StoreFront from './components/StoreFront';
import LoginScreen from './components/LoginScreen';
import AdminDashboard from './components/AdminDashboard';
import AdminEditor from './components/AdminEditor';

// Solo persisten datos no sensibles
const PRODUCTS_STORAGE_KEY = 'faerie_enchanted_products';
const LIKES_STORAGE_KEY = 'faerie_enchanted_likes';

/** Parsea y valida JSON de localStorage de forma segura */
function safeParseArray<T>(raw: string | null): T[] | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch (e) {
    if (process.env.NODE_ENV === 'development') {
      console.warn('[Storage] Error al parsear JSON:', e);
    }
    return null;
  }
}

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [likedProductIds, setLikedProductIds] = useState<string[]>([]);
  const [view, setView] = useState<AppView>('store');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  // Sesión de admin solo en memoria (no en localStorage)
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);

  // 1. Inicialización al montar
  useEffect(() => {
    const savedProducts = safeParseArray<Product>(
      localStorage.getItem(PRODUCTS_STORAGE_KEY)
    );
    setProducts(savedProducts ?? INITIAL_PRODUCTS);
    if (!savedProducts) {
      localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(INITIAL_PRODUCTS));
    }

    const savedLikes = safeParseArray<string>(
      localStorage.getItem(LIKES_STORAGE_KEY)
    );
    if (savedLikes) setLikedProductIds(savedLikes);
  }, []);

  // 2. Persistir productos en localStorage
  const saveProductsToStorage = (updatedProducts: Product[]) => {
    setProducts(updatedProducts);
    localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(updatedProducts));
  };

  // 3. Toggle de likes
  const handleToggleLike = (id: string) => {
    setLikedProductIds(prev => {
      const updated = prev.includes(id)
        ? prev.filter(item => item !== id)
        : [...prev, id];
      localStorage.setItem(LIKES_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  // 4. Login — sesión solo en estado React
  const handleLoginSuccess = () => {
    setIsAdminLoggedIn(true);
    setView('admin_dashboard');
  };

  // 5. Logout
  const handleLogout = () => {
    setIsAdminLoggedIn(false);
    setView('store');
  };

  // 6. Navegación con guard de autenticación
  const handleAddProductClick = () => {
    if (!isAdminLoggedIn) return;
    setEditingProduct(null);
    setView('admin_editor');
  };

  const handleEditProductClick = (product: Product) => {
    if (!isAdminLoggedIn) return;
    setEditingProduct(product);
    setView('admin_editor');
  };

  // 7. Eliminar producto
  const handleDeleteProduct = (id: string) => {
    if (!isAdminLoggedIn) return;
    const updated = products.filter(p => p.id !== id);
    saveProductsToStorage(updated);
    setLikedProductIds(prev => {
      const updatedLikes = prev.filter(item => item !== id);
      localStorage.setItem(LIKES_STORAGE_KEY, JSON.stringify(updatedLikes));
      return updatedLikes;
    });
  };

  // 8. Guardar producto (crear o editar)
  const handleSaveProduct = (updatedProduct: Product) => {
    if (!isAdminLoggedIn) return;
    const result = editingProduct
      ? products.map(p => p.id === updatedProduct.id ? updatedProduct : p)
      : [updatedProduct, ...products];
    saveProductsToStorage(result);
    setView('admin_dashboard');
    setEditingProduct(null);
  };

  const handleCancelEditor = () => {
    setView('admin_dashboard');
    setEditingProduct(null);
  };

  // Acceso al panel admin con guard
  const handleAdminAccess = () => {
    setView(isAdminLoggedIn ? 'admin_dashboard' : 'login');
  };

  return (
    <div className="bg-background text-on-background min-h-screen">
      {view === 'store' && (
        <StoreFront
          products={products}
          likedProductIds={likedProductIds}
          onToggleLike={handleToggleLike}
          onAdminAccess={handleAdminAccess}
          isAdminLoggedIn={isAdminLoggedIn}
        />
      )}

      {view === 'login' && (
        <LoginScreen
          onLoginSuccess={handleLoginSuccess}
          onBack={() => setView('store')}
        />
      )}

      {/* Solo renderiza si está autenticado */}
      {view === 'admin_dashboard' && isAdminLoggedIn && (
        <AdminDashboard
          products={products}
          onAddProduct={handleAddProductClick}
          onEditProduct={handleEditProductClick}
          onDeleteProduct={handleDeleteProduct}
          onLogout={handleLogout}
          onGoToStorefront={() => setView('store')}
        />
      )}

      {view === 'admin_editor' && isAdminLoggedIn && (
        <AdminEditor
          product={editingProduct}
          onSave={handleSaveProduct}
          onCancel={handleCancelEditor}
        />
      )}
    </div>
  );
}
