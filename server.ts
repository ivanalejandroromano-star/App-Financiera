import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  const fetchWithTimeout = async (url: string, timeout = 10000) => {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(url, { signal: controller.signal });
      clearTimeout(id);
      return response;
    } catch (e: any) {
      clearTimeout(id);
      if (e.name === 'AbortError') {
        throw new Error(`Request timed out for ${url} after ${timeout}ms`);
      }
      throw e;
    }
  };

  // API Routes
  app.get('/api/usd-rates', async (req, res) => {
    try {
      console.log('Fetching USD rates...');
      let data;
      
      try {
        const response = await fetchWithTimeout('https://dolarapi.com/v1/dolares');
        if (!response.ok) throw new Error(`DolarAPI returned ${response.status}`);
        data = await response.json();
      } catch (err) {
        console.log('Primary API (DolarAPI) slow or failed, trying fallback...');
        try {
          const fallbackResponse = await fetchWithTimeout('https://api.bluelytics.com.ar/v2/latest', 8000);
          if (!fallbackResponse.ok) throw new Error(`Bluelytics returned ${fallbackResponse.status}`);
          const fallbackData = await fallbackResponse.json();
          
          data = [
            { casa: 'oficial', venta: fallbackData?.oficial?.value_sell || 0, compra: fallbackData?.oficial?.value_buy || 0 },
            { casa: 'blue', venta: fallbackData?.blue?.value_sell || 0, compra: fallbackData?.blue?.value_buy || 0 },
            { casa: 'mep', venta: fallbackData?.blue?.value_sell || 0, compra: fallbackData?.blue?.value_buy || 0 },
            { casa: 'tarjeta', venta: (fallbackData?.oficial?.value_sell || 0) * 1.6, compra: fallbackData?.oficial?.value_buy || 0 },
            { casa: 'cripto', venta: fallbackData?.blue?.value_sell || 0, compra: fallbackData?.blue?.value_buy || 0 },
            { casa: 'ccl', venta: fallbackData?.blue?.value_sell || 0, compra: fallbackData?.blue?.value_buy || 0 },
          ];
        } catch (fallbackErr) {
          console.error('All APIs failed. Using static fallback.', fallbackErr);
          // Ultimate static fallback (approximate rates as of late 2025/early 2026)
          const staticRates = {
            oficial: { venta: 1050, compra: 1010 },
            blue: { venta: 1350, compra: 1330 },
            tarjeta: { venta: 1680, compra: 1010 },
            crypto: { venta: 1360, compra: 1340 },
            mep: { venta: 1300, compra: 1290 },
            ccl: { venta: 1330, compra: 1320 },
            lastUpdate: new Date().toISOString(),
            isStatic: true
          };
          return res.json(staticRates);
        }
      }
      
      // Map to a more usable format for our app
      const findRate = (casa: string, searchTerm: string) => {
        return data.find((d: any) => 
          d.casa === casa || 
          d.nombre?.toLowerCase().includes(searchTerm) ||
          d.casa?.toLowerCase().includes(searchTerm)
        );
      };

      const fallback = { venta: 0, compra: 0 };

      const rates = {
        oficial: findRate('oficial', 'oficial') || fallback,
        blue: findRate('blue', 'blue') || fallback,
        tarjeta: findRate('tarjeta', 'tarjeta') || fallback,
        crypto: findRate('cripto', 'cripto') || findRate('cripto', 'crypto') || fallback,
        mep: findRate('mep', 'mep') || findRate('bolsa', 'bolsa') || fallback,
        ccl: findRate('ccl', 'ccl') || findRate('contado', 'liqui') || fallback,
        lastUpdate: new Date().toISOString()
      };
      
      // Fallback for MEP if still 0
      if (rates.mep.venta === 0 && rates.blue.venta > 0) {
        rates.mep = { ...rates.blue, venta: rates.blue.venta * 0.98, compra: rates.blue.compra * 0.98 }; // Rough estimate
      }
      
      console.log('Successfully fetched rates');
      res.json(rates);
    } catch (error) {
      console.error('Error in /api/usd-rates:', error);
      res.status(500).json({ error: 'Failed to fetch rates', details: error instanceof Error ? error.message : String(error) });
    }
  });

  app.get('/api/crypto-price/:symbol', async (req, res) => {
    try {
      const { symbol } = req.params;
      console.log(`Fetching price for ${symbol}...`);
      
      // Use CoinGecko for simplicity and reliability
      const response = await fetchWithTimeout(`https://api.coingecko.com/api/v3/simple/price?ids=${symbol.toLowerCase()}&vs_currencies=usd`, 10000);
      const data = await response.json();
      
      res.json(data);
    } catch (error) {
      console.error('Error fetching crypto price:', error);
      res.status(500).json({ error: 'Failed to fetch price' });
    }
  });

  // Vite integration
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
