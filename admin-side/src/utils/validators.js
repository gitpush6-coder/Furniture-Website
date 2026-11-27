export const VALID_ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export const ORDER_STATUS_TRANSITIONS = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Processing', 'Cancelled'],
  Processing: ['Shipped', 'Cancelled'],
  Shipped: ['Delivered'],
  Delivered: [],
  Cancelled: [],
};

export const VALID_PAYMENT_STATUSES = ['Pending', 'Paid', 'Cancelled', 'Refunded'];

export const NEXT_FULFILLMENT_STEP = {
  Pending: { nextStatus: 'Confirmed', label: 'Confirm Order' },
  Confirmed: { nextStatus: 'Processing', label: 'Start Processing' },
  Processing: { nextStatus: 'Shipped', label: 'Mark as Shipped' },
  Shipped: { nextStatus: 'Delivered', label: 'Mark as Delivered' },
};

export const normalizeOrderStatusLabel = (rawStatus) => {
  const normalized = String(rawStatus || '').trim().toLowerCase();
  const matched = VALID_ORDER_STATUSES.find((st) => st.toLowerCase() === normalized);
  return matched || String(rawStatus || 'Pending').trim() || 'Pending';
};

export const normalizePaymentStatusLabel = (rawStatus) => {
  const normalized = String(rawStatus || '').trim().toLowerCase();
  const matched = VALID_PAYMENT_STATUSES.find((st) => st.toLowerCase() === normalized);
  return matched || String(rawStatus || 'Pending').trim() || 'Pending';
};

export const isValidDocumentId = (val) =>
  typeof val === 'string' && /^[A-Za-z0-9_-]{2,100}$/.test(val.trim());

export const isValidImagePath = (val) => {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (!trimmed || trimmed.length > 500 || /\s/.test(trimmed)) return false;
  return trimmed.startsWith('/images/') || trimmed.startsWith('https://');
};

export const validateProductInput = (data) => {
  const errors = [];
  if (!isValidDocumentId(data.id)) {
    errors.push('Product ID must be 2-100 characters (letters, numbers, hyphens, underscores).');
  }
  if (!data.name || !String(data.name).trim() || String(data.name).trim().length > 200) {
    errors.push('Product name is required (max 200 characters).');
  }
  if (!data.category || !String(data.category).trim()) {
    errors.push('Category is required.');
  }
  if (!data.description || !String(data.description).trim()) {
    errors.push('Product description is required.');
  }
  const price = Number(data.price);
  if (!Number.isFinite(price) || price <= 0 || price > 10000000) {
    errors.push('Price must be a positive number up to ₹1,00,00,000.');
  }
  if (
    data.originalPrice !== '' &&
    data.originalPrice !== null &&
    data.originalPrice !== undefined
  ) {
    const orig = Number(data.originalPrice);
    if (!Number.isFinite(orig) || orig < price || orig > 10000000) {
      errors.push('Original price must be greater than or equal to selling price.');
    }
  }
  if (!isValidImagePath(data.image)) {
    errors.push('Primary image must start with /images/ or https:// and contain no spaces.');
  }
  if (data.secondaryImage && !isValidImagePath(data.secondaryImage)) {
    errors.push('Secondary image must start with /images/ or https:// and contain no spaces.');
  }
  if (Array.isArray(data.galleryImages)) {
    data.galleryImages.forEach((imgUrl, idx) => {
      if (imgUrl && !isValidImagePath(imgUrl)) {
        errors.push(`Gallery image ${idx + 1} must start with /images/ or https:// and contain no spaces.`);
      }
    });
  }
  if (
    data.stockQuantity !== '' &&
    data.stockQuantity !== null &&
    data.stockQuantity !== undefined
  ) {
    const qty = Number(data.stockQuantity);
    if (!Number.isInteger(qty) || qty < 0 || qty > 100000) {
      errors.push('Stock quantity must be a whole number (0 - 100,000).');
    }
  }
  if (Array.isArray(data.variants)) {
    data.variants.forEach((v, idx) => {
      const hasRawPrice = v.price !== '' && v.price !== null && v.price !== undefined;
      const vp = Number(hasRawPrice ? v.price : price);
      if (!Number.isFinite(vp) || vp <= 0 || vp > 10000000) {
        errors.push(`Variant row ${idx + 1} must have a valid positive price.`);
      }
      if (
        v.originalPrice !== '' &&
        v.originalPrice !== null &&
        v.originalPrice !== undefined
      ) {
        const vOrig = Number(v.originalPrice);
        if (!Number.isFinite(vOrig) || vOrig < vp || vOrig > 10000000) {
          errors.push(
            `Variant row ${idx + 1} original price must be greater than or equal to variant price.`
          );
        }
      }
      if (v.image && !isValidImagePath(v.image)) {
        errors.push(`Variant row ${idx + 1} image must start with /images/ or https://.`);
      }
    });
  }
  return errors;
};

export const validateCategoryInput = (data) => {
  const errors = [];
  if (!isValidDocumentId(data.id)) {
    errors.push('Category ID/slug must be 2-100 characters (letters, numbers, hyphens, underscores).');
  }
  if (!data.name || !String(data.name).trim() || String(data.name).trim().length > 120) {
    errors.push('Category name is required (max 120 characters).');
  }
  if (!data.description || !String(data.description).trim()) {
    errors.push('Category description is required.');
  }
  if (!isValidImagePath(data.image)) {
    errors.push('Category image must start with /images/ or https:// and contain no spaces.');
  }
  return errors;
};

export const validateCodPaymentConfirmation = (currentOrder) => {
  if (!currentOrder) {
    return 'Order record is required.';
  }
  const paymentMethod = String(currentOrder.paymentMethod || '').trim().toUpperCase();
  if (paymentMethod !== 'COD') {
    return `Unsupported payment method "${currentOrder.paymentMethod || 'Unknown'}". Only COD orders can be marked as Cash Received.`;
  }
  const currentPaymentStatus = normalizePaymentStatusLabel(currentOrder.paymentStatus);
  if (currentPaymentStatus === 'Paid') {
    return 'This order has already been marked as Paid and cannot be paid again.';
  }
  if (currentPaymentStatus !== 'Pending') {
    return `Cannot confirm cash receipt when payment status is "${currentPaymentStatus}".`;
  }
  const currentOrderStatus = normalizeOrderStatusLabel(currentOrder.orderStatus);
  if (currentOrderStatus === 'Cancelled') {
    return 'Cannot mark a cancelled order as Paid.';
  }
  return null;
};

export const validateOrderStatusUpdate = (currentOrder, nextOrderStatus, nextPaymentStatus) => {
  if (!VALID_ORDER_STATUSES.includes(nextOrderStatus)) {
    return `Unsupported order status "${nextOrderStatus}".`;
  }
  if (!VALID_PAYMENT_STATUSES.includes(nextPaymentStatus)) {
    return `Unsupported payment status "${nextPaymentStatus}".`;
  }
  const currentStatus = normalizeOrderStatusLabel(currentOrder?.orderStatus);
  const currentPaymentStatus = normalizePaymentStatusLabel(currentOrder?.paymentStatus);

  if (nextOrderStatus !== currentStatus) {
    const allowed = ORDER_STATUS_TRANSITIONS[currentStatus] || [];
    if (!allowed.includes(nextOrderStatus)) {
      return `Invalid status transition from "${currentStatus}" to "${nextOrderStatus}". Allowed: ${
        allowed.length > 0 ? allowed.join(', ') : 'none (terminal status)'
      }.`;
    }
  }

  if (nextPaymentStatus !== currentPaymentStatus) {
    if (nextOrderStatus !== currentStatus) {
      return 'Order status and payment status must be updated separately so fulfillment and cash confirmation stay independent.';
    }
    if (nextPaymentStatus === 'Paid') {
      return validateCodPaymentConfirmation({
        ...currentOrder,
        orderStatus: nextOrderStatus,
      });
    }
    if (currentPaymentStatus === 'Paid' && nextPaymentStatus !== 'Refunded') {
      return 'Already-paid orders cannot be changed back to Pending or Cancelled.';
    }
    if (currentPaymentStatus !== 'Pending' && currentPaymentStatus !== 'Paid') {
      return `Cannot change payment status from "${currentPaymentStatus}" to "${nextPaymentStatus}".`;
    }
  }
  return null;
};

export const VALID_MESSAGE_STATUSES = ['New', 'In Progress', 'Responded', 'Closed'];

export const MESSAGE_STATUS_TRANSITIONS = {
  New: ['In Progress', 'Responded', 'Closed'],
  'In Progress': ['Responded', 'Closed'],
  Responded: ['Closed'],
  Closed: ['In Progress'],
};

export const validateMessageStatusUpdate = (currentStatusRaw, nextStatus) => {
  if (!VALID_MESSAGE_STATUSES.includes(nextStatus)) {
    return `Unsupported message status "${nextStatus}".`;
  }
  const currentStatus = VALID_MESSAGE_STATUSES.includes(currentStatusRaw)
    ? currentStatusRaw
    : 'New';
  if (nextStatus === currentStatus) return null;
  const allowed = MESSAGE_STATUS_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(nextStatus)) {
    return `Invalid status transition from "${currentStatus}" to "${nextStatus}". Allowed: ${
      allowed.length > 0 ? allowed.join(', ') : 'none'
    }.`;
  }
  return null;
};

export const validateInternalMessageNote = (noteText) => {
  const trimmed = String(noteText || '').trim();
  if (!trimmed) return 'Note content cannot be empty.';
  if (trimmed.length > 2000) return 'Note must be 2,000 characters or fewer.';
  return null;
};
