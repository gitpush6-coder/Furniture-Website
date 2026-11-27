export const formatPrice = (amount) => {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
};

export const toTimestampMs = (value) => {
  if (!value) return 0;
  if (typeof value?.toDate === 'function') return value.toDate().getTime();
  if (typeof value?.seconds === 'number') return value.seconds * 1000;
  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
};

export const formatDateTime = (value) => {
  if (!value) return 'N/A';
  let dateObj = null;
  if (typeof value?.toDate === 'function') {
    dateObj = value.toDate();
  } else if (typeof value?.seconds === 'number') {
    dateObj = new Date(value.seconds * 1000);
  } else {
    dateObj = new Date(value);
  }
  if (!dateObj || Number.isNaN(dateObj.getTime())) return 'N/A';
  return dateObj.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatDate = (value) => {
  if (!value) return 'N/A';
  let dateObj = null;
  if (typeof value?.toDate === 'function') {
    dateObj = value.toDate();
  } else if (typeof value?.seconds === 'number') {
    dateObj = new Date(value.seconds * 1000);
  } else {
    dateObj = new Date(value);
  }
  if (!dateObj || Number.isNaN(dateObj.getTime())) return 'N/A';
  return dateObj.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const calculateDiscount = (price, originalPrice) => {
  const p = Number(price);
  const o = Number(originalPrice);
  if (!Number.isFinite(p) || !Number.isFinite(o) || o <= p || o <= 0) return 0;
  return Math.round(((o - p) / o) * 100);
};

export const slugifyId = (raw) =>
  String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
