import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { db, firebaseConfigError } from '../config/firebase';
import { toReadableFirestoreError } from '../utils/errorHelpers';
import { toTimestampMs } from '../utils/formatters';

const ensureDb = () => {
  if (!db) {
    throw new Error(
      firebaseConfigError ||
        'Cloud Firestore is not configured. Check admin-side/.env.local.'
    );
  }
};

/**
 * Strictly READ-ONLY customer directory service.
 * Never edits, creates, or deletes customer profiles or Auth credentials.
 */
export const listCustomers = async () => {
  ensureDb();
  try {
    const snap = await getDocs(collection(db, 'customers'));
    const customers = snap.docs.map((d) => ({
      uid: d.id,
      ...d.data(),
    }));
    customers.sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
    return customers;
  } catch (err) {
    throw toReadableFirestoreError(err, 'reading customer profiles');
  }
};

export const getCustomerWithOrders = async (customerUid) => {
  ensureDb();
  if (!customerUid) {
    throw new Error('Customer UID is required.');
  }

  try {
    const profileRef = doc(db, 'customers', customerUid);
    const ordersQuery = query(
      collection(db, 'orders'),
      where('customerUid', '==', customerUid),
      orderBy('createdAt', 'desc')
    );

    const [profileSnap, ordersSnap] = await Promise.all([
      getDoc(profileRef),
      getDocs(ordersQuery).catch(async (err) => {
        if (err?.code === 'failed-precondition') {
          return getDocs(query(collection(db, 'orders'), where('customerUid', '==', customerUid)));
        }
        throw err;
      }),
    ]);

    if (!profileSnap.exists()) {
      return null;
    }

    const orders = ordersSnap.docs.map((d) => {
      const data = d.data();
      return {
        orderId: data.orderId || d.id,
        customerUid,
        itemCount:
          typeof data.itemCount === 'number'
            ? data.itemCount
            : Array.isArray(data.items)
              ? data.items.length
              : 0,
        estimatedTotal: Number(data.estimatedTotal ?? data.subtotal ?? 0),
        paymentMethod: data.paymentMethod || 'COD',
        paymentStatus: data.paymentStatus || 'Pending',
        orderStatus: data.orderStatus || 'Pending',
        createdAt: data.createdAt || null,
      };
    });

    orders.sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));

    const totalOrders = orders.length;
    const totalOrderValue = orders.reduce((acc, o) => acc + Number(o.estimatedTotal || 0), 0);
    const deliveredOrderValue = orders
      .filter((o) => o.orderStatus === 'Delivered')
      .reduce((acc, o) => acc + Number(o.estimatedTotal || 0), 0);

    return {
      profile: { uid: profileSnap.id, ...profileSnap.data() },
      orders,
      summary: {
        totalOrders,
        totalOrderValue,
        deliveredOrderValue,
      },
    };
  } catch (err) {
    throw toReadableFirestoreError(err, `loading customer "${customerUid}"`);
  }
};
