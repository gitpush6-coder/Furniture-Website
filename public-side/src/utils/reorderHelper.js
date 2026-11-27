import { fetchVisibleProductById } from '../services/productService';

/**
 * Reorders items from a past order into the customer's active CartContext.
 * Strictly checks live Firestore catalogue visibility, stock, variants, and current prices.
 */
export const reorderItems = async (
  orderItems,
  { addToCart, addToast, setIsCartOpen, getCatalogProduct }
) => {
  if (!orderItems || orderItems.length === 0) {
    if (addToast) {
      addToast({
        title: 'No Items to Reorder',
        message: 'This order does not contain any items.',
        type: 'error',
      });
    }
    return { success: false, addedCount: 0, unavailableCount: 0 };
  }

  let addedCount = 0;
  const unavailableMessages = [];

  for (const item of orderItems) {
    const prodId = item.productId || item.id;
    let catalogProduct = getCatalogProduct ? getCatalogProduct(prodId) : null;
    if (!catalogProduct) {
      try {
        catalogProduct = await fetchVisibleProductById(prodId);
      } catch {
        catalogProduct = null;
      }
    }

    // 1. Verify product still exists & is visible in active catalogue
    if (!catalogProduct || catalogProduct.visible === false) {
      unavailableMessages.push(`"${item.name}" is no longer in our active catalogue.`);
      continue;
    }

    // 2. Check if product itself is marked out of stock
    if (catalogProduct.inStock === false) {
      unavailableMessages.push(`"${item.name}" is currently out of stock.`);
      continue;
    }

    let resolvedPrice = catalogProduct.price;
    let resolvedImage = catalogProduct.image;
    let variantIsAvailable = true;

    // 3. Variant verification if historical item had selectedColor or selectedMaterial
    const hasColorVariant = Boolean(item.selectedColor);
    const hasMaterialVariant = Boolean(item.selectedMaterial);

    if (hasColorVariant || hasMaterialVariant) {
      if (catalogProduct.variants && catalogProduct.variants.length > 0) {
        // Look for exact match in configured variants
        const matchingVariant = catalogProduct.variants.find((v) => {
          const colorMatch = !hasColorVariant || v.color?.toLowerCase() === item.selectedColor?.toLowerCase();
          const matMatch = !hasMaterialVariant || v.material?.toLowerCase() === item.selectedMaterial?.toLowerCase();
          return colorMatch && matMatch;
        });

        if (!matchingVariant) {
          unavailableMessages.push(
            `"${item.name}" in ${[item.selectedColor, item.selectedMaterial].filter(Boolean).join(' / ')} is no longer offered.`
          );
          variantIsAvailable = false;
        } else if (matchingVariant.inStock === false) {
          unavailableMessages.push(
            `"${item.name}" (${[item.selectedColor, item.selectedMaterial].filter(Boolean).join(' / ')}) is out of stock.`
          );
          variantIsAvailable = false;
        } else {
          // Use current variant price and image
          resolvedPrice = typeof matchingVariant.price === 'number' ? matchingVariant.price : catalogProduct.price;
          resolvedImage = matchingVariant.image || catalogProduct.image;
        }
      } else {
        // Product has separate colors or materials arrays without combined variants
        if (hasColorVariant && catalogProduct.colors && catalogProduct.colors.length > 0) {
          const colorExists = catalogProduct.colors.some(
            (c) => c.name?.toLowerCase() === item.selectedColor?.toLowerCase()
          );
          if (!colorExists) {
            unavailableMessages.push(`Colour "${item.selectedColor}" for "${item.name}" is unavailable.`);
            variantIsAvailable = false;
          }
        }

        if (hasMaterialVariant && catalogProduct.materials && catalogProduct.materials.length > 0) {
          const matExists = catalogProduct.materials.some(
            (m) => m.name?.toLowerCase() === item.selectedMaterial?.toLowerCase()
          );
          if (!matExists) {
            unavailableMessages.push(`Material "${item.selectedMaterial}" for "${item.name}" is unavailable.`);
            variantIsAvailable = false;
          }
        }
      }
    }

    // 4. Safely add to cart if all validation checks passed
    if (variantIsAvailable) {
      addToCart(catalogProduct, item.quantity || 1, {
        selectedColor: item.selectedColor || undefined,
        selectedMaterial: item.selectedMaterial || undefined,
        price: resolvedPrice,
        image: resolvedImage,
      });
      addedCount++;
    }
  }

  // 5. User Feedback Notifications
  if (addedCount > 0) {
    if (addToast) {
      addToast({
        title: 'Added to Shopping Bag',
        message: `${addedCount} ${addedCount === 1 ? 'creation' : 'creations'} added to your bag at current catalogue prices.`,
        type: 'cart',
      });
    }
    if (setIsCartOpen) {
      setIsCartOpen(true);
    }
  }

  if (unavailableMessages.length > 0 && addToast) {
    addToast({
      title: 'Item Availability Notice',
      message: unavailableMessages.slice(0, 2).join(' '),
      type: 'error',
    });
  }

  return {
    success: addedCount > 0,
    addedCount,
    unavailableCount: unavailableMessages.length,
    unavailableMessages,
  };
};
