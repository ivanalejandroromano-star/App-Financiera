import { useState, useEffect } from 'react';
import { USDRates } from '@/src/types';

export function useUSDRates() {
  const [rates, setRates] = useState<USDRates | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let retries = 0;
    const maxRetries = 3;

    async function fetchRates() {
      try {
        const response = await fetch('/api/usd-rates', {
          cache: 'no-cache',
          headers: { 'Accept': 'application/json' }
        });
        
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || `Server responded with ${response.status}`);
        }
        const data = await response.json();
        setRates(data);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching USD rates:', error);
        if (retries < maxRetries) {
          retries++;
          setTimeout(fetchRates, 2000 * retries);
        } else {
          setLoading(false);
        }
      } 
    }

    fetchRates();
    // Refresh every 5 minutes
    const interval = setInterval(fetchRates, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  return { rates, loading };
}
