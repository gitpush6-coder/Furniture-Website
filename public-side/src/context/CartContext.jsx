import React, { createContext, useContext, useState, useEffect } from 'react';
import { useCatalog } from './CatalogContext';

const CartContext = createContext();

const CART_STORAGE_KEY = 'ap_furniture_cart';
export const FREE_DELIVERY_THRESHOLD = 9999;

export const generateCartLineId = (productId, selectedColor, selectedMaterial) => {
  const colorPart = typeof selectedColor === 'object' ? selectedColor?.name : selectedColor;
  const matPart = typeof selectedMaterial === 'object' ? selectedMaterial?.name : selectedMaterial;
  const slug = [productId, colorPart, matPart]
    .filter(Boolean)
    .join('-')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  return slug || productId;
};

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch (err) {
      console.warn('Could not save cart to localStorage', err);
    }
  }, [cartItems]);

  const addToCart = (product, quantity = 1, options = {}) => {
    const selectedColor =
      options.selectedColor !== undefined
        ? (typeof options.selectedColor === 'object' ? options.selectedColor.name : options.selectedColor)
        : (product.colors && product.colors.length > 0 ? product.colors[0].name : product.color || '');

    const selectedMaterial =
      options.selectedMaterial !== undefined
        ? (typeof options.selectedMaterial === 'object' ? options.selectedMaterial.name : options.selectedMaterial)
        : (product.materials && product.materials.length > 0 ? product.materials[0].name : product.material || '');

    const price = typeof options.price === 'number' ? options.price : product.price;
    const originalPrice = typeof options.originalPrice === 'number' ? options.originalPrice : product.originalPrice;
    const image = options.image || product.image;

    const cartLineId = generateCartLineId(product.id, selectedColor, selectedMaterial);

    setCartItems((prevItems) => {
      const existingIndex = prevItems.findIndex((item) => {
        if (item.cartLineId) {
          return item.cartLineId === cartLineId;
        }
        return (
          item.id === product.id &&
          (item.selectedColor || '') === (selectedColor || '') &&
          (item.selectedMaterial || '') === (selectedMaterial || '')
        );
      });

      if (existingIndex > -1) {
        return prevItems.map((item, idx) =>
          idx === existingIndex
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }

      const newLineItem = {
        ...product,
        cartLineId,
        selectedColor,
        selectedMaterial,
        price,
        originalPrice,
        image,
        quantity,
      };

      return [...prevItems, newLineItem];
    });
  };

  const removeFromCart = (lineIdentifier) => {
    setCartItems((prev) =>
      prev.filter((item) => {
        const itemKey = item.cartLineId || item.id;
        return itemKey !== lineIdentifier;
      })
    );
  };

  const updateQuantity = (lineIdentifier, delta) => {
    setCartItems((prev) =>
      prev
        .map((item) => {
          const itemKey = item.cartLineId || item.id;
          if (itemKey === lineIdentifier) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const clearCart = () => setCartItems([]);

  const { storeSettings } = useCatalog();
  const resolvedThreshold =
    typeof storeSettings?.freeDeliveryThreshold === 'number' &&
    storeSettings.freeDeliveryThreshold >= 0
      ? storeSettings.freeDeliveryThreshold
      : FREE_DELIVERY_THRESHOLD;

  const cartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const cartSubtotal = cartItems.reduce(
    (acc, item) => acc + item.price * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        cartItems,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartCount,
        cartSubtotal,
        freeDeliveryThreshold: resolvedThreshold,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
