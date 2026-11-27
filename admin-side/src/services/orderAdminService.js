import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { db, firebaseConfigError } from '../config/firebase';
import { toReadableFirestoreError } from '../utils/errorHelpers';
import {
  normalizeOrderStatusLabel,
  normalizePaymentStatusLabel,
  validateCodPaymentConfirmation,
  validateOrderStatusUpdate,
} from '../utils/validators';
import { toTimestampMs } from '../utils/formatters';

const ORDERS_COLLECTION = 'orders';

const ensureDb = () => {
  if (!db) {
    throw new Error(
      firebaseConfigError ||
        'Cloud Firestore is not configured. Check admin-side/.env.local.'
    );
  }
};

const normalizeOrderParent = (docSnap) => {
  const data = docSnap.data();
  const customerName = data.customerName || data.customer?.fullName || '';
  const customerMobile = data.customerMobile || data.customer?.mobile || '';
  const customerEmail = data.customerEmail || data.customer?.email || '';
  const customer = data.customer || {
    fullName: customerName,
    mobile: customerMobile,
    ...(customerEmail ? { email: customerEmail } : {}),
  };

  return {
    id: docSnap.id,
    orderId: data.orderId || docSnap.id,
    customerUid: data.customerUid || '',
    customerName,
    customerMobile,
    customerEmail,
    customer,
    address: data.address || {},
    itemIds: Array.isArray(data.itemIds) ? data.itemIds : [],
    itemCount: Number(data.itemCount || 0),
    subtotal: Number(data.subtotal || 0),
    delivery: data.delivery || 'Calculated at delivery',
    estimatedTotal: Number(data.estimatedTotal ?? data.subtotal ?? 0),
    paymentMethod: data.paymentMethod || 'COD',
    orderStatus: normalizeOrderStatusLabel(data.orderStatus || 'Pending'),
    paymentStatus: normalizePaymentStatusLabel(data.paymentStatus || 'Pending'),
    createdAt: data.createdAt || null,
    updatedAt: data.updatedAt || null,
    shippedAt: data.shippedAt || null,
    deliveredAt: data.deliveredAt || null,
    paidAt: data.paidAt || null,
  };
};

/**
 * Lists all top-level customer orders sorted newest first via collection(db, 'orders').
 */
export const listAllOrders = async () => {
  ensureDb();
  try {
    const snap = await getDocs(
      query(collection(db, ORDERS_COLLECTION), orderBy('createdAt', 'desc'))
    );
    const orders = snap.docs.map(normalizeOrderParent);
    orders.sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
    return orders;
  } catch (err) {
    throw toReadableFirestoreError(
      err,
      'listing top-level orders (orders ordered by createdAt desc)'
    );
  }
};

/**
 * Fetches orders/{orderId} and its orders/{orderId}/items subcollection.
 * Supports both getOrderWithItems(orderId) and legacy (customerUid, orderId) signatures.
 */
export const getOrderWithItems = async (orderIdOrCustomerUid, maybeOrderId) => {
  ensureDb();
  const orderId = maybeOrderId || orderIdOrCustomerUid;
  const expectedUid = maybeOrderId ? orderIdOrCustomerUid : null;

  if (!orderId) {
    throw new Error('Order ID is required.');
  }

  try {
    const orderRef = doc(db, ORDERS_COLLECTION, orderId);
    const itemsRef = collection(db, ORDERS_COLLECTION, orderId, 'items');

    const [orderSnap, itemsSnap] = await Promise.all([
      getDoc(orderRef),
      getDocs(itemsRef),
    ]);

    if (!orderSnap.exists()) {
      return null;
    }

    const rawParent = orderSnap.data();
    if (expectedUid && rawParent.customerUid && rawParent.customerUid !== expectedUid) {
      return null;
    }

    const subItems = itemsSnap.docs
      .map((d) => {
        const itemData = d.data();
        return {
          itemId: d.id,
          ...itemData,
          productId: itemData.productId || itemData.id,
          id: itemData.id || itemData.productId,
        };
      })
      .sort((a, b) => a.itemId.localeCompare(b.itemId));

    const items =
      subItems.length > 0
        ? subItems
        : Array.isArray(rawParent.items)
          ? rawParent.items.map((item, idx) => ({
              itemId: item.cartLineId || item.productId || item.id || `item-${idx}`,
              ...item,
              productId: item.productId || item.id,
              id: item.id || item.productId,
            }))
          : [];

    return {
      ...normalizeOrderParent(orderSnap),
      items,
    };
  } catch (err) {
    throw toReadableFirestoreError(err, `loading order "${orderId}"`);
  }
};

export const updateOrderStatus = async (
  orderIdOrCustomerUid,
  orderIdOrNextStatus,
  nextOrderStatusOrPayment,
  maybePaymentStatus
) => {
  ensureDb();
  const usesLegacyFourArgs = maybePaymentStatus !== undefined;
  const orderId = usesLegacyFourArgs ? orderIdOrNextStatus : orderIdOrCustomerUid;
  const nextOrderStatus = usesLegacyFourArgs ? nextOrderStatusOrPayment : orderIdOrNextStatus;
  const nextPaymentStatus = usesLegacyFourArgs ? maybePaymentStatus : nextOrderStatusOrPayment;

  if (!orderId) {
    throw new Error('Order ID is required.');
  }

  const orderRef = doc(db, ORDERS_COLLECTION, orderId);
  try {
    const currentSnap = await getDoc(orderRef);
    if (!currentSnap.exists()) {
      throw new Error(`Order "${orderId}" was not found.`);
    }

    const currentOrder = normalizeOrderParent(currentSnap);
    const validationErr = validateOrderStatusUpdate(
      currentOrder,
      nextOrderStatus,
      nextPaymentStatus
    );
    if (validationErr) {
      throw new Error(validationErr);
    }

    const updatePayload = {
      orderStatus: nextOrderStatus,
      paymentStatus: nextPaymentStatus,
      updatedAt: serverTimestamp(),
    };

    if (currentOrder.orderStatus !== 'Shipped' && nextOrderStatus === 'Shipped') {
      updatePayload.shippedAt = serverTimestamp();
    }
    if (currentOrder.orderStatus !== 'Delivered' && nextOrderStatus === 'Delivered') {
      updatePayload.deliveredAt = serverTimestamp();
    }
    if (currentOrder.paymentStatus !== 'Paid' && nextPaymentStatus === 'Paid') {
      updatePayload.paymentMethod = 'COD';
      updatePayload.paidAt = serverTimestamp();
    }

    await updateDoc(orderRef, updatePayload);

    return await getOrderWithItems(orderId);
  } catch (err) {
    if (
      err.message?.includes('Invalid status') ||
      err.message?.includes('COD') ||
      err.message?.includes('Paid') ||
      err.message?.includes('paid') ||
      err.message?.includes('Order status and payment status') ||
      err.message?.includes('Unsupported') ||
      err.message?.includes('not found')
    ) {
      throw err;
    }
    throw toReadableFirestoreError(err, `updating status for order "${orderId}"`);
  }
};

/**
 * Explicitly marks a COD order as Paid / Cash Received while preserving its current orderStatus.
 */
export const markCodOrderPaid = async (orderId) => {
  ensureDb();
  if (!orderId) {
    throw new Error('Order ID is required.');
  }

  const orderRef = doc(db, ORDERS_COLLECTION, orderId);
  try {
    const currentSnap = await getDoc(orderRef);
    if (!currentSnap.exists()) {
      throw new Error(`Order "${orderId}" was not found.`);
    }

    const currentOrder = normalizeOrderParent(currentSnap);
    const validationErr = validateCodPaymentConfirmation(currentOrder);
    if (validationErr) {
      throw new Error(validationErr);
    }

    await updateDoc(orderRef, {
      paymentStatus: 'Paid',
      paymentMethod: 'COD',
      paidAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return await getOrderWithItems(orderId);
  } catch (err) {
    if (
      err.message?.includes('COD') ||
      err.message?.includes('Paid') ||
      err.message?.includes('paid') ||
      err.message?.includes('Unsupported') ||
      err.message?.includes('Cannot') ||
      err.message?.includes('not found')
    ) {
      throw err;
    }
    throw toReadableFirestoreError(err, `confirming COD cash payment for order "${orderId}"`);
  }
};
