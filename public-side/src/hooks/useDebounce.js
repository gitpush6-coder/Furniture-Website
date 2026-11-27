import { useState, useEffect } from 'react';

/**
 * useDebounce hook - delays updating value until delayMs has elapsed
 * @param {any} value
 * @param {number} delayMs
 */
export function useDebounce(value, delayMs = 300) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delayMs]);

  return debouncedValue;
}
