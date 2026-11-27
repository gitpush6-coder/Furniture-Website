export const classifyFirestoreError = (err, contextLabel = 'Firestore operation') => {
  const code = err?.code || '';

  if (code === 'permission-denied') {
    return {
      status: 'permission-denied',
      code,
      message: `Permission denied by Firestore rules for ${contextLabel}.`,
    };
  }

  if (code === 'failed-precondition') {
    return {
      status: 'index-required',
      code,
      message: `A required Firestore index is missing or not ready for ${contextLabel}.`,
    };
  }

  if (code === 'unavailable' || code === 'network-request-failed') {
    return {
      status: 'network-error',
      code,
      message: `Unable to reach Cloud Firestore during ${contextLabel}. Please check your connection.`,
    };
  }

  if (code === 'not-found') {
    return {
      status: 'not-found',
      code,
      message: `Requested record was not found for ${contextLabel}.`,
    };
  }

  return {
    status: 'error',
    code: code || 'unknown-error',
    message: err?.message || `Failed during ${contextLabel}.`,
  };
};

export const toReadableFirestoreError = (err, contextLabel) => {
  const classified = classifyFirestoreError(err, contextLabel);
  const wrapped = new Error(classified.message);
  wrapped.code = classified.code;
  wrapped.status = classified.status;
  return wrapped;
};
