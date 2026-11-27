import {
  collection,
  getAggregateFromServer,
  getCountFromServer,
  getDocs,
  query,
  orderBy,
  limit,
  sum,
  where,
} from 'firebase/firestore';
import { db, firebaseConfigError } from '../config/firebase';
import { classifyFirestoreError } from '../utils/errorHelpers';

export const ORDER_STATUS_KEYS = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export const RECENT_ORDERS_LIMIT = 6;

const wrapErrorMetric = (err, contextLabel) => {
  const c = classifyFirestoreError(err, contextLabel);
  return {
    status: c.status,
    code: c.code,
    error: c.message,
    data: null,
  };
};

const classifyCountResult = (settledResult, contextLabel) => {
  if (settledResult.status === 'fulfilled') {
    return {
      status: 'ready',
      code: null,
      error: null,
      data: {
        count: settledResult.value.data().count,
      },
    };
  }
  return wrapErrorMetric(settledResult.reason, contextLabel);
};

const classifyAggregateValueResult = (settledResult, contextLabel) => {
  if (settledResult.status === 'fulfilled') {
    return {
      status: 'ready',
      code: null,
      error: null,
      data: {
        value: Number(settledResult.value.data().totalValue || 0),
      },
    };
  }
  return wrapErrorMetric(settledResult.reason, contextLabel);
};

const classifyRecentOrdersResult = (settledResult) => {
  if (settledResult.status !== 'fulfilled') {
    return wrapErrorMetric(
      settledResult.reason,
      'recent orders (top-level orders ordered by createdAt desc)'
    );
  }

  const items = settledResult.value.docs.map((d) => {
    const data = d.data();
    return {
      orderId: data.orderId || d.id,
      customerUid: data.customerUid || '',
      customerName: data.customerName || data.customer?.fullName || 'Customer',
      itemCount:
        typeof data.itemCount === 'number'
          ? data.itemCount
          : Array.isArray(data.items)
            ? data.items.length
            : 0,
      subtotal: Number(data.estimatedTotal ?? data.subtotal ?? 0),
      paymentMethod: data.paymentMethod || 'COD',
      orderStatus: data.orderStatus || 'Pending',
      paymentStatus: data.paymentStatus || 'Pending',
      createdAt: data.createdAt || null,
    };
  });

  return {
    status: 'ready',
    code: null,
    error: null,
    data: {
      items,
      limit: RECENT_ORDERS_LIMIT,
    },
  };
};

/**
 * Fetches exact Firestore server-side counts, COD order value sums, and the latest 6 orders
 * directly from the top-level `orders` collection (`collection(db, 'orders')`).
 */
export const fetchDashboardOverview = async () => {
  if (!db) {
    throw new Error(
      firebaseConfigError ||
        'Cloud Firestore is not configured. Check admin-side/.env.local.'
    );
  }

  const ordersRef = collection(db, 'orders');
  const messagesRef = collection(db, 'messages');

  const [
    productsRes,
    productsVisibleRes,
    categoriesRes,
    categoriesVisibleRes,
    customersRes,
    ordersTotalRes,
    placedCodValueRes,
    recentOrdersRes,
    messagesTotalRes,
    messagesNewRes,
    messagesInProgressRes,
    messagesRespondedRes,
    ...statusCountResults
  ] = await Promise.allSettled([
    getCountFromServer(collection(db, 'products')),
    getCountFromServer(query(collection(db, 'products'), where('visible', '==', true))),
    getCountFromServer(collection(db, 'categories')),
    getCountFromServer(query(collection(db, 'categories'), where('visible', '==', true))),
    getCountFromServer(collection(db, 'customers')),
    getCountFromServer(ordersRef),
    getAggregateFromServer(ordersRef, {
      totalValue: sum('estimatedTotal'),
    }),
    getDocs(
      query(
        ordersRef,
        orderBy('createdAt', 'desc'),
        limit(RECENT_ORDERS_LIMIT)
      )
    ),
    getCountFromServer(messagesRef),
    getCountFromServer(query(messagesRef, where('status', '==', 'New'))),
    getCountFromServer(query(messagesRef, where('status', '==', 'In Progress'))),
    getCountFromServer(query(messagesRef, where('status', '==', 'Responded'))),
    ...ORDER_STATUS_KEYS.map((statusKey) =>
      getCountFromServer(query(ordersRef, where('orderStatus', '==', statusKey)))
    ),
  ]);

  const statusBreakdown = {};
  ORDER_STATUS_KEYS.forEach((statusKey, index) => {
    statusBreakdown[statusKey] = classifyCountResult(
      statusCountResults[index],
      `orders with orderStatus == "${statusKey}"`
    );
  });

  const archivedProducts =
    productsRes.status === 'fulfilled' && productsVisibleRes.status === 'fulfilled'
      ? {
          status: 'ready',
          code: null,
          error: null,
          data: {
            count: Math.max(
              0,
              productsRes.value.data().count - productsVisibleRes.value.data().count
            ),
          },
        }
      : productsRes.status !== 'fulfilled'
        ? wrapErrorMetric(productsRes.reason, 'archived products count')
        : wrapErrorMetric(productsVisibleRes.reason, 'archived products count');

  return {
    fetchedAt: new Date().toISOString(),
    products: classifyCountResult(productsRes, 'products collection'),
    productsVisible: classifyCountResult(productsVisibleRes, 'visible products count'),
    productsArchived: archivedProducts,
    categories: classifyCountResult(categoriesRes, 'categories collection'),
    categoriesVisible: classifyCountResult(categoriesVisibleRes, 'visible categories count'),
    customers: classifyCountResult(customersRes, 'customers collection'),
    ordersTotal: classifyCountResult(ordersTotalRes, 'top-level orders total'),
    pendingOrders: statusBreakdown.Pending,
    processingOrders: statusBreakdown.Processing,
    shippedOrders: statusBreakdown.Shipped,
    deliveredOrders: statusBreakdown.Delivered,
    cancelledOrders: statusBreakdown.Cancelled,
    placedCodValue: classifyAggregateValueResult(
      placedCodValueRes,
      'placed COD order value aggregation'
    ),
    messagesTotal: classifyCountResult(messagesTotalRes, 'total customer messages'),
    messagesNew: classifyCountResult(messagesNewRes, 'new customer messages'),
    messagesInProgress: classifyCountResult(messagesInProgressRes, 'in-progress messages'),
    messagesResponded: classifyCountResult(messagesRespondedRes, 'responded messages'),
    statusBreakdown,
    recentOrders: classifyRecentOrdersResult(recentOrdersRes),
  };
};
