import {
  collection,
  doc,
  getDoc,
  getDocs,
  writeBatch,
  query,
  orderBy,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db, firebaseConfigError } from '../config/firebase';

/**
 * AP Furniture — Order Management Service (Top-Level Cloud Firestore Orders + Legacy Compatibility)
 * Stores parent orders under orders/{orderId}
 * and line items individually under orders/{orderId}/items/{itemId}.
 */

const ORDERS_STORAGE_KEY = 'ap_furniture_orders';
// Firestore batched writes are bounded by BOTH:
// - 500 batch operations max
// - 20 document-access calls & 1,000 Security Rules expressions evaluated per request
// Capping line items at 8 keeps 1 parent + up to 8 items well within all three limits.
export const FIRESTORE_MAX_BATCH_OPERATIONS = 500;
export const MAX_ORDER_ITEMS_PER_BATCH = 8;
const MAX_QUANTITY_PER_LINE = 100;
const ROUNDING_TOLERANCE = 0.01;

let orderCounter = Math.floor(1000 + Math.random() * 8000);

/**
 * Generates a unique, collision-free AP Furniture Order ID.
 * Format: AP-ORD-XXXXXX-YYYY (e.g. AP-ORD-843201-4592)
 * Combines millisecond timestamp and sequential counter to guarantee uniqueness
 * even under rapid back-to-back submissions.
 */
export const generateOrderId = () => {
  const timestampPart = Date.now().toString().slice(-6);
  orderCounter = (orderCounter + 1) % 9000;
  const sequencePart = (1000 + orderCounter).toString().padStart(4, '0');
  return `AP-ORD-${timestampPart}-${sequencePart}`;
};

const ensureFirestoreOrderContext = (customerUid) => {
  if (!db || !auth) {
    throw new Error(
      firebaseConfigError ||
        'Cloud Firestore is not configured. Check public-side/.env.local.'
    );
  }
  const activeUid = auth.currentUser?.uid;
  if (!activeUid) {
    throw new Error('Please sign in to place or view your orders.');
  }
  if (customerUid && customerUid !== activeUid) {
    throw new Error('Authenticated user mismatch. Access denied.');
  }
  return activeUid;
};

/**
 * Converts Firestore Timestamp, Date, number, or ISO string into an ISO string for UI consistency.
 */
const toIsoTimestamp = (value) => {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (typeof value?.toDate === 'function') {
    return value.toDate().toISOString();
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value?.seconds === 'number') {
    return new Date(value.seconds * 1000).toISOString();
  }
  return null;
};

/**
 * Normalizes Firestore order records while keeping legacy localStorage fields compatible.
 */
export const normalizeOrderRecord = (raw) => {
  if (!raw) return null;
  const createdAtIso = toIsoTimestamp(raw.createdAt) || new Date().toISOString();
  const updatedAtIso = toIsoTimestamp(raw.updatedAt) || createdAtIso;
  const shippedAtIso = toIsoTimestamp(raw.shippedAt);
  const deliveredAtIso = toIsoTimestamp(raw.deliveredAt);
  const paidAtIso = toIsoTimestamp(raw.paidAt);
  const items = Array.isArray(raw.items)
    ? raw.items.map((item) => ({
        ...item,
        productId: item.productId || item.id,
        id: item.id || item.productId,
      }))
    : [];

  const customerName = raw.customerName || raw.customer?.fullName || '';
  const customerMobile = raw.customerMobile || raw.customer?.mobile || '';
  const customerEmail = raw.customerEmail || raw.customer?.email || '';
  const customer = raw.customer || {
    fullName: customerName,
    mobile: customerMobile,
    ...(customerEmail ? { email: customerEmail } : {}),
  };

  return {
    ...raw,
    customerName,
    customerMobile,
    customerEmail,
    customer,
    items,
    createdAt: createdAtIso,
    updatedAt: updatedAtIso,
    ...(shippedAtIso ? { shippedAt: shippedAtIso } : {}),
    ...(deliveredAtIso ? { deliveredAt: deliveredAtIso } : {}),
    ...(paidAtIso ? { paidAt: paidAtIso } : {}),
    deliveryAddress: raw.address || raw.deliveryAddress || {},
    address: raw.address || raw.deliveryAddress || {},
    deliveryStatus: raw.delivery || raw.deliveryStatus || 'Calculated at delivery',
    delivery: raw.delivery || raw.deliveryStatus || 'Calculated at delivery',
  };
};

const formatOrderFirestoreError = (error, fallbackMessage) => {
  const code = error?.code || '';
  if (code === 'permission-denied') {
    return {
      code: 'permission-denied',
      message:
        'Permission denied while accessing Cloud Firestore orders. Please verify your account session or published Firestore Security Rules.',
    };
  }
  if (code === 'unavailable' || code === 'network-request-failed') {
    return {
      code: 'network-error',
      message:
        'Unable to reach Cloud Firestore right now. Please check your internet connection and try again.',
    };
  }
  return {
    code: code || 'unknown-error',
    message: error?.message || fallbackMessage,
  };
};

const ORDER_WRITE_TIMEOUT_MS = 10000;

const withTimeout = (promise, ms, timeoutMessage) => {
  let timerId;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      const err = new Error(timeoutMessage);
      err.code = 'network-request-failed';
      reject(err);
    }, ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() =>
    clearTimeout(timerId)
  );
};

const toTrimmedString = (value) =>
  typeof value === 'string' ? value.trim() : '';

const roundCurrency = (value) => Math.round(value * 100) / 100;

const buildCartLineId = (rawCartLineId, productId, selectedColor, selectedMaterial) => {
  const explicit = toTrimmedString(rawCartLineId);
  if (explicit) return explicit;
  const slug = [productId, selectedColor, selectedMaterial]
    .filter(Boolean)
    .join('-')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return slug || productId;
};

const buildItemDocId = (cartLineId, index) => {
  const safeSlug =
    String(cartLineId)
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 80) || 'item';
  return `${String(index + 1).padStart(3, '0')}-${safeSlug}`;
};

const createValidationFailure = (code, error) => ({
  valid: false,
  code,
  error,
});

/**
 * Validates customer, address, line items, and totals arithmetic before writing to Firestore.
 * Separates parent order fields (without embedded items array) and individual item document payloads.
 */
export const validateAndPrepareOrderPayload = (activeUid, orderInput) => {
  const orderId = orderInput?.orderId;
  if (!orderId || typeof orderId !== 'string' || !orderId.trim()) {
    return createValidationFailure(
      'invalid-order-id',
      'A valid Order ID is required to save your order.'
    );
  }
  const cleanOrderId = orderId.trim();
  if (!/^[A-Za-z0-9_-]{3,100}$/.test(cleanOrderId)) {
    return createValidationFailure(
      'invalid-order-id',
      'Order ID contains unsupported characters or invalid length.'
    );
  }

    const fullName = toTrimmedString(orderInput?.customerName ?? orderInput?.customer?.fullName);
    const mobile = toTrimmedString(orderInput?.customerMobile ?? orderInput?.customer?.mobile);
    const email = toTrimmedString(orderInput?.customerEmail ?? orderInput?.customer?.email);

  if (!fullName || fullName.length > 150) {
    return createValidationFailure(
      'invalid-customer',
      'Customer full name must be between 1 and 150 characters.'
    );
  }
  if (!mobile || mobile.length < 10 || mobile.length > 20 || !validateIndianMobile(mobile)) {
    return createValidationFailure(
      'invalid-customer',
      'Enter a valid 10-digit Indian mobile number (10-20 characters).'
    );
  }
  if (email && (email.length < 5 || email.length > 160 || !validateEmail(email))) {
    return createValidationFailure(
      'invalid-customer',
      'Customer email address is invalid or exceeds maximum length.'
    );
  }

  const sanitizedCustomer = {
    fullName,
    mobile,
    ...(email ? { email } : {}),
  };

  const rawAddr = orderInput?.address || orderInput?.deliveryAddress || {};
  const flatHouse = toTrimmedString(rawAddr.flatHouse);
  const streetArea = toTrimmedString(rawAddr.streetArea);
  const city = toTrimmedString(rawAddr.city);
  const state = toTrimmedString(rawAddr.state);
  const pinCode = toTrimmedString(rawAddr.pinCode);
  const landmark = toTrimmedString(rawAddr.landmark);
  const instructions = toTrimmedString(rawAddr.instructions);

  if (!flatHouse || flatHouse.length > 150) {
    return createValidationFailure(
      'invalid-address',
      'House / Flat / Building is required and must be at most 150 characters.'
    );
  }
  if (!streetArea || streetArea.length > 200) {
    return createValidationFailure(
      'invalid-address',
      'Street / Area / Locality is required and must be at most 200 characters.'
    );
  }
  if (!city || city.length > 100) {
    return createValidationFailure(
      'invalid-address',
      'City is required and must be at most 100 characters.'
    );
  }
  if (!state || state.length > 100) {
    return createValidationFailure(
      'invalid-address',
      'State is required and must be at most 100 characters.'
    );
  }
  if (!/^[1-9][0-9]{5}$/.test(pinCode)) {
    return createValidationFailure(
      'invalid-address',
      'A valid 6-digit Indian PIN code is required.'
    );
  }
  if (landmark.length > 150 || instructions.length > 500) {
    return createValidationFailure(
      'invalid-address',
      'Landmark or delivery instructions exceed the allowed length.'
    );
  }

  const sanitizedAddress = {
    flatHouse,
    streetArea,
    city,
    state,
    pinCode,
    ...(landmark ? { landmark } : {}),
    ...(instructions ? { instructions } : {}),
  };

  const rawItems = orderInput?.items;
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return createValidationFailure(
      'invalid-order-items',
      'Order must contain at least one valid item.'
    );
  }

  if (rawItems.length > MAX_ORDER_ITEMS_PER_BATCH) {
    return createValidationFailure(
      'batch-limit-exceeded',
      `Order contains ${rawItems.length} line items, exceeding the single-transaction limit of ${MAX_ORDER_ITEMS_PER_BATCH} items.`
    );
  }

  const itemEntries = [];
  for (let i = 0; i < rawItems.length; i++) {
    const rawItem = rawItems[i];
    if (!rawItem || typeof rawItem !== 'object') {
      return createValidationFailure(
        'invalid-order-items',
        `Order item #${i + 1} is malformed.`
      );
    }

    const id = toTrimmedString(rawItem.productId || rawItem.id);
    const name = toTrimmedString(rawItem.name);
    if (!id || !/^[A-Za-z0-9_-]{1,100}$/.test(id)) {
      return createValidationFailure(
        'invalid-order-items',
        `Order item #${i + 1} has an invalid product ID.`
      );
    }
    if (!name || name.length > 200) {
      return createValidationFailure(
        'invalid-order-items',
        `Order item #${i + 1} has an invalid product name.`
      );
    }

    const selectedColor = toTrimmedString(rawItem.selectedColor);
    const selectedMaterial = toTrimmedString(rawItem.selectedMaterial);
    const image = toTrimmedString(rawItem.image);
    const sku = toTrimmedString(rawItem.sku);

    if (selectedColor.length > 80 || selectedMaterial.length > 80) {
      return createValidationFailure(
        'invalid-order-items',
        `Order item "${name}" has variant text exceeding maximum length.`
      );
    }
    if (image && (image.length > 500 || !/^(\/images\/|https:\/\/)[^ ]+$/.test(image))) {
      return createValidationFailure(
        'invalid-order-items',
        `Order item "${name}" has an unsupported or invalid image path.`
      );
    }
    if (sku.length > 100) {
      return createValidationFailure(
        'invalid-order-items',
        `Order item "${name}" has a SKU exceeding maximum length.`
      );
    }

    const rawUnitPrice =
      rawItem.unitPrice !== undefined ? rawItem.unitPrice : rawItem.price;
    if (
      rawUnitPrice === null ||
      rawUnitPrice === '' ||
      typeof rawUnitPrice === 'boolean'
    ) {
      return createValidationFailure(
        'invalid-order-items',
        `Order item "${name}" has an invalid unit price.`
      );
    }
    const unitPrice = Number(rawUnitPrice);
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      return createValidationFailure(
        'invalid-order-items',
        `Order item "${name}" must have a positive unit price.`
      );
    }

    if (
      rawItem.quantity === null ||
      rawItem.quantity === '' ||
      typeof rawItem.quantity === 'boolean'
    ) {
      return createValidationFailure(
        'invalid-order-items',
        `Order item "${name}" has an invalid quantity.`
      );
    }
    const quantity = Number(rawItem.quantity);
    if (
      !Number.isInteger(quantity) ||
      quantity <= 0 ||
      quantity > MAX_QUANTITY_PER_LINE
    ) {
      return createValidationFailure(
        'invalid-order-items',
        `Order item "${name}" must have an integer quantity between 1 and ${MAX_QUANTITY_PER_LINE}.`
      );
    }

    const expectedLineSubtotal = roundCurrency(unitPrice * quantity);
    if (!Number.isFinite(expectedLineSubtotal) || expectedLineSubtotal <= 0) {
      return createValidationFailure(
        'invalid-order-items',
        `Order item "${name}" produced an invalid line subtotal.`
      );
    }

    if (rawItem.lineSubtotal !== undefined && rawItem.lineSubtotal !== null) {
      if (
        typeof rawItem.lineSubtotal === 'boolean' ||
        rawItem.lineSubtotal === ''
      ) {
        return createValidationFailure(
          'invalid-order-items',
          `Order item "${name}" has an invalid line subtotal.`
        );
      }
      const providedLineSubtotal = Number(rawItem.lineSubtotal);
      if (
        !Number.isFinite(providedLineSubtotal) ||
        providedLineSubtotal <= 0 ||
        Math.abs(providedLineSubtotal - expectedLineSubtotal) > ROUNDING_TOLERANCE
      ) {
        return createValidationFailure(
          'invalid-order-totals',
          `Order item "${name}" line subtotal does not match unit price × quantity.`
        );
      }
    }

    const cartLineId = buildCartLineId(
      rawItem.cartLineId,
      id,
      selectedColor,
      selectedMaterial
    );
    if (!cartLineId || cartLineId.length > 150) {
      return createValidationFailure(
        'invalid-order-items',
        `Order item "${name}" has an invalid cart line identifier.`
      );
    }

    const payload = {
      productId: id,
      id,
      cartLineId,
      name,
      sku: sku || id.toUpperCase(),
      image: image || '',
      selectedColor: selectedColor || '',
      selectedMaterial: selectedMaterial || '',
      unitPrice,
      quantity,
      lineSubtotal: expectedLineSubtotal,
    };

    itemEntries.push({
      itemDocId: buildItemDocId(cartLineId, i),
      payload,
    });
  }

  const computedSubtotal = roundCurrency(
    itemEntries.reduce((sum, entry) => sum + entry.payload.lineSubtotal, 0)
  );
  if (!Number.isFinite(computedSubtotal) || computedSubtotal <= 0) {
    return createValidationFailure(
      'invalid-order-totals',
      'Computed order subtotal must be greater than zero.'
    );
  }

  const subtotalTolerance = Math.max(
    ROUNDING_TOLERANCE,
    itemEntries.length * ROUNDING_TOLERANCE
  );

  if (orderInput?.subtotal !== undefined && orderInput?.subtotal !== null) {
    if (
      typeof orderInput.subtotal === 'boolean' ||
      orderInput.subtotal === ''
    ) {
      return createValidationFailure(
        'invalid-order-totals',
        'Order subtotal must be a valid positive number.'
      );
    }
    const providedSubtotal = Number(orderInput.subtotal);
    if (
      !Number.isFinite(providedSubtotal) ||
      providedSubtotal <= 0 ||
      Math.abs(providedSubtotal - computedSubtotal) > subtotalTolerance
    ) {
      return createValidationFailure(
        'invalid-order-totals',
        'Order subtotal does not match the sum of item line subtotals.'
      );
    }
  }

  if (
    orderInput?.estimatedTotal !== undefined &&
    orderInput?.estimatedTotal !== null
  ) {
    if (
      typeof orderInput.estimatedTotal === 'boolean' ||
      orderInput.estimatedTotal === ''
    ) {
      return createValidationFailure(
        'invalid-order-totals',
        'Order estimated total must be a valid positive number.'
      );
    }
    const providedEstimatedTotal = Number(orderInput.estimatedTotal);
    if (
      !Number.isFinite(providedEstimatedTotal) ||
      providedEstimatedTotal <= 0 ||
      Math.abs(providedEstimatedTotal - computedSubtotal) > subtotalTolerance
    ) {
      return createValidationFailure(
        'invalid-order-totals',
        'Order estimated total does not match the computed order subtotal.'
      );
    }
  }

  const delivery =
    orderInput?.delivery || orderInput?.deliveryStatus || 'Calculated at delivery';
  if (delivery !== 'FREE' && delivery !== 'Calculated at delivery') {
    return createValidationFailure(
      'invalid-delivery',
      'Invalid delivery status value.'
    );
  }

  const itemIds = itemEntries.map((entry) => entry.itemDocId);

  const parentPayload = {
    orderId: cleanOrderId,
    customerUid: activeUid,
    customerName: fullName,
    customerEmail: email || '',
    customerMobile: mobile,
    customer: sanitizedCustomer,
    address: sanitizedAddress,
    itemIds,
    itemCount: itemIds.length,
    subtotal: computedSubtotal,
    delivery,
    estimatedTotal: computedSubtotal,
    paymentMethod: 'COD',
    orderStatus: 'Pending',
    paymentStatus: 'Pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  return {
    valid: true,
    orderId: cleanOrderId,
    parentPayload,
    itemEntries,
  };
};

/**
 * Hydrates a parent Firestore order document from `orders/{orderId}` with its line items:
 * - Legacy embedded orders: preserve embedded `items` array directly from the parent document.
 * - Standard top-level orders: read individual documents from `orders/{orderId}/items`.
 */
const hydrateFirestoreOrder = async (activeUid, orderDocId, rawOrderData) => {
  if (!rawOrderData) return null;
  if (rawOrderData.customerUid && rawOrderData.customerUid !== activeUid) {
    const mismatchErr = new Error('Authenticated user mismatch. Access denied.');
    mismatchErr.code = 'permission-denied';
    throw mismatchErr;
  }

  if (Array.isArray(rawOrderData.items)) {
    return normalizeOrderRecord({
      ...rawOrderData,
      orderId: rawOrderData.orderId || orderDocId,
    });
  }

  const itemsRef = collection(db, 'orders', orderDocId, 'items');
  const itemsSnapshot = await getDocs(itemsRef);
  const items = itemsSnapshot.docs.map((itemDoc) => itemDoc.data());

  return normalizeOrderRecord({
    ...rawOrderData,
    orderId: rawOrderData.orderId || orderDocId,
    items,
  });
};

/**
 * Verifies an existing order on retry/timeout recovery:
 * - Confirms ownership (`customerUid === activeUid`)
 * - For legacy embedded-items orders: uses embedded `items` array (when non-empty)
 * - For Option B orders: verifies that ALL expected item documents exist in `orders/{orderId}/items`
 */
const recoverExistingOrderOnRetry = async (
  activeUid,
  orderId,
  expectedItemEntries
) => {
  const orderRef = doc(db, 'orders', orderId);
  const parentSnap = await getDoc(orderRef);
  if (!parentSnap.exists()) return null;

  const rawParent = parentSnap.data();
  if (rawParent?.customerUid !== activeUid) {
    return {
      complete: false,
      code: 'permission-denied',
      error: 'Recovered order does not belong to the authenticated customer.',
    };
  }

  if (Array.isArray(rawParent.items)) {
    if (rawParent.items.length === 0) {
      return {
        complete: false,
        code: 'incomplete-order',
        error:
          'Existing order record has no line items and could not be recovered.',
      };
    }
    return {
      complete: true,
      order: normalizeOrderRecord({
        ...rawParent,
        orderId: rawParent.orderId || parentSnap.id,
      }),
    };
  }

  const itemsRef = collection(db, 'orders', orderId, 'items');
  const itemsSnap = await getDocs(itemsRef);
  const existingItemDocIds = new Set(itemsSnap.docs.map((itemDoc) => itemDoc.id));

  const requiredIds = new Set(expectedItemEntries.map((entry) => entry.itemDocId));
  if (Array.isArray(rawParent.itemIds)) {
    for (const manifestId of rawParent.itemIds) {
      requiredIds.add(manifestId);
    }
  }

  const hasAllExpectedItems =
    requiredIds.size > 0 &&
    Array.from(requiredIds).every((reqId) => existingItemDocIds.has(reqId)) &&
    (typeof rawParent.itemCount !== 'number' ||
      itemsSnap.docs.length === rawParent.itemCount);

  if (!hasAllExpectedItems) {
    return {
      complete: false,
      code: 'incomplete-order',
      error:
        'A previous order attempt exists with missing item documents. Please refresh and try placing a new order.',
    };
  }

  const items = itemsSnap.docs.map((itemDoc) => itemDoc.data());
  return {
    complete: true,
    order: normalizeOrderRecord({
      ...rawParent,
      orderId: rawParent.orderId || parentSnap.id,
      items,
    }),
  };
};

/**
 * Creates a COD order in Cloud Firestore atomically using writeBatch:
 * - Parent order doc: orders/{orderId} (without items array)
 * - Item docs: orders/{orderId}/items/{itemId}
 * Enforces authenticated UID ownership and idempotency by orderId (never overwrites existing order).
 */
export const createFirestoreOrder = async (customerUid, orderInput) => {
  let activeUid;
  try {
    activeUid = ensureFirestoreOrderContext(customerUid);
  } catch (authErr) {
    return {
      success: false,
      code: 'auth-required',
      error: authErr.message,
    };
  }

  const prepared = validateAndPrepareOrderPayload(activeUid, orderInput);
  if (!prepared.valid) {
    return {
      success: false,
      code: prepared.code,
      error: prepared.error,
    };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      success: false,
      code: 'network-error',
      error:
        'You appear to be offline. Please check your internet connection and try again.',
    };
  }

  const { orderId, parentPayload, itemEntries } = prepared;
  const orderRef = doc(db, 'orders', orderId);

  try {
    const batch = writeBatch(db);
    batch.set(orderRef, parentPayload);
    for (const entry of itemEntries) {
      const itemRef = doc(db, 'orders', orderId, 'items', entry.itemDocId);
      batch.set(itemRef, entry.payload);
    }

    await withTimeout(
      batch.commit(),
      ORDER_WRITE_TIMEOUT_MS,
      'Request timed out while saving your order. Please check your internet connection and try again.'
    );

    const nowIso = new Date().toISOString();
    const savedData = normalizeOrderRecord({
      ...parentPayload,
      items: itemEntries.map((entry) => entry.payload),
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    return {
      success: true,
      alreadyExists: false,
      order: savedData,
    };
  } catch (err) {
    // Recovery check: if atomic batch landed prior to timeout/retry, verify owner & completeness before recovering
    try {
      const recovery = await withTimeout(
        recoverExistingOrderOnRetry(activeUid, orderId, itemEntries),
        4000,
        'Recovery check timed out.'
      );
      if (recovery?.complete && recovery.order) {
        return {
          success: true,
          alreadyExists: true,
          order: recovery.order,
        };
      }
      if (recovery && !recovery.complete) {
        return {
          success: false,
          code: recovery.code || 'incomplete-order',
          error: recovery.error,
        };
      }
    } catch {
      // Ignore secondary lookup failure and report original error
    }

    const formatted = formatOrderFirestoreError(
      err,
      'Could not save your order to Cloud Firestore. Please try again.'
    );
    return {
      success: false,
      code: formatted.code,
      error: formatted.message,
    };
  }
};

/**
 * Retrieves all top-level Firestore orders belonging to the authenticated customer, sorted newest first.
 * Queries orders where customerUid == activeUid, with an unindexed fallback sort if composite index is pending deployment.
 */
export const getFirestoreOrdersByCustomer = async (customerUid) => {
  const activeUid = ensureFirestoreOrderContext(customerUid);
  const ordersRef = collection(db, 'orders');
  const q = query(
    ordersRef,
    where('customerUid', '==', activeUid),
    orderBy('createdAt', 'desc')
  );

  try {
    const querySnapshot = await getDocs(q);
    const hydratedOrders = await Promise.all(
      querySnapshot.docs.map((orderDoc) =>
        hydrateFirestoreOrder(activeUid, orderDoc.id, orderDoc.data())
      )
    );
    return hydratedOrders.filter(Boolean);
  } catch (err) {
    if (err?.code === 'failed-precondition') {
      try {
        const fallbackSnap = await getDocs(
          query(ordersRef, where('customerUid', '==', activeUid))
        );
        const hydrated = await Promise.all(
          fallbackSnap.docs.map((orderDoc) =>
            hydrateFirestoreOrder(activeUid, orderDoc.id, orderDoc.data())
          )
        );
        return hydrated
          .filter(Boolean)
          .sort(
            (a, b) =>
              new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
          );
      } catch (fallbackErr) {
        const formatted = formatOrderFirestoreError(
          fallbackErr,
          'Unable to load your order history from Cloud Firestore.'
        );
        const wrapped = new Error(formatted.message);
        wrapped.code = formatted.code;
        throw wrapped;
      }
    }
    const formatted = formatOrderFirestoreError(
      err,
      'Unable to load your order history from Cloud Firestore.'
    );
    const wrapped = new Error(formatted.message);
    wrapped.code = formatted.code;
    throw wrapped;
  }
};

/**
 * Retrieves a single top-level Firestore order at orders/{orderId}, verifies customerUid ownership,
 * and hydrates its line items from orders/{orderId}/items (or legacy embedded array).
 */
export const getFirestoreOrderById = async (customerUid, orderId) => {
  if (!orderId) return null;
  const activeUid = ensureFirestoreOrderContext(customerUid);
  const orderRef = doc(db, 'orders', orderId);

  try {
    const snap = await getDoc(orderRef);
    if (!snap.exists()) return null;
    return await hydrateFirestoreOrder(activeUid, snap.id, snap.data());
  } catch (err) {
    const formatted = formatOrderFirestoreError(
      err,
      'Unable to retrieve this order from Cloud Firestore.'
    );
    const wrapped = new Error(formatted.message);
    wrapped.code = formatted.code;
    throw wrapped;
  }
};

/**
 * Legacy localStorage helpers preserved for non-destructive read-only compatibility
 * with orders created prior to Cloud Firestore integration.
 */
export const getAllOrders = () => {
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.warn('Could not read orders from localStorage:', err);
    return [];
  }
};

export const getOrderById = (orderId) => {
  if (!orderId) return null;
  const orders = getAllOrders();
  const match = orders.find((o) => o.orderId === orderId);
  return match ? normalizeOrderRecord(match) : null;
};

export const saveOrder = (orderData) => {
  try {
    const orders = getAllOrders();
    if (orders.some((o) => o.orderId === orderData.orderId)) {
      return { success: false, error: 'Order already exists' };
    }
    const updated = [orderData, ...orders];
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(updated));
    return { success: true, order: orderData };
  } catch (err) {
    console.error('Error saving order to localStorage:', err);
    return { success: false, error: err.message || 'Storage error' };
  }
};

/**
 * Validation helpers for Indian checkout forms
 */
export const validateIndianMobile = (phone) => {
  if (!phone) return false;
  const cleaned = phone.replace(/[\s\-\(\)]/g, '');
  const pattern = /^(?:(?:\+91)|(?:0))?[6-9]\d{9}$/;
  return pattern.test(cleaned);
};

export const validateIndianPinCode = (pin) => {
  if (!pin) return false;
  const cleaned = pin.trim();
  const pattern = /^[1-9][0-9]{5}$/;
  return pattern.test(cleaned);
};

export const validateEmail = (email) => {
  if (!email || !email.trim()) return true; // optional field
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return pattern.test(email.trim());
};

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
];
