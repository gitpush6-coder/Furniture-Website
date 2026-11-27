import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import {
  fetchVisibleProducts,
  fetchVisibleCategories,
  subscribeToLiveCatalog,
} from '../services/productService';

const CatalogContext = createContext();

export const CatalogProvider = ({ children }) => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [storeSettings, setStoreSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [subKey, setSubKey] = useState(0);

  useEffect(() => {
    setLoading(true);
    setError(null);

    const unsubscribe = subscribeToLiveCatalog({
      onUpdate: ({ products: nextProducts, categories: nextCategories, storeSettings: nextSettings }) => {
        setProducts(nextProducts);
        setCategories(nextCategories);
        setStoreSettings(nextSettings);
        setError(null);
        setLoading(false);
      },
      onError: (errMsg) => {
        setError(errMsg || 'Unable to load storefront catalogue from Cloud Firestore.');
        setLoading(false);
      },
    });

    return () => unsubscribe();
  }, [subKey]);

  const refreshCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [prods, cats] = await Promise.all([
        fetchVisibleProducts(),
        fetchVisibleCategories(),
      ]);
      const counts = {};
      prods.forEach((p) => {
        if (p.category) counts[p.category] = (counts[p.category] || 0) + 1;
      });
      setProducts(prods);
      setCategories(
        cats
          .map((c) => ({ ...c, itemCount: counts[c.id] ?? 0 }))
          .sort((a, b) => String(a.name || a.id).localeCompare(String(b.name || b.id)))
      );
      setSubKey((k) => k + 1);
    } catch (err) {
      setError(err?.message || 'Unable to load storefront catalogue from Cloud Firestore.');
      setLoading(false);
    }
  }, []);

  const getProductById = useCallback(
    (id) => {
      if (!id) return null;
      return products.find((p) => p.id === id) || null;
    },
    [products]
  );

  const getRelatedProducts = useCallback(
    (productId, category, limitCount = 4) => {
      return products
        .filter((p) => p.category === category && p.id !== productId)
        .slice(0, limitCount);
    },
    [products]
  );

  const value = useMemo(
    () => ({
      products,
      categories,
      storeSettings,
      loading,
      error,
      refreshCatalog,
      getProductById,
      getRelatedProducts,
    }),
    [
      products,
      categories,
      storeSettings,
      loading,
      error,
      refreshCatalog,
      getProductById,
      getRelatedProducts,
    ]
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
};

export const useCatalog = () => {
  const ctx = useContext(CatalogContext);
  if (!ctx) {
    throw new Error('useCatalog must be used within a CatalogProvider');
  }
  return ctx;
};
