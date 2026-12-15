import { useEffect, useState } from 'react';
import axios from 'axios';

// Display live capacity without treating a cart as a reservation.
export default function usePreorderAvailability(productIds) {
  const idsKey = [...new Set(productIds)].sort().join(',');
  const [availability, setAvailability] = useState({});

  useEffect(() => {
    if (!idsKey) return;
    let active = true;
    const refresh = async () => {
      const entries = await Promise.all(idsKey.split(',').map(async id => {
        try {
          const { data } = await axios.get(`/api/products/${encodeURIComponent(id)}`);
          const remaining = data.isPreorder && Number.isFinite(data.preorderLimit) && Number.isFinite(data.preorderReserved)
            ? Math.max(0, data.preorderLimit - data.preorderReserved) : null;
          return [id, remaining];
        } catch { return [id, null]; }
      }));
      if (active) setAvailability(Object.fromEntries(entries));
    };
    refresh();
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener('focus', refresh);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('focus', refresh); };
  }, [idsKey]);

  return availability;
}
