# Hags Flora ERP Architecture

## Layers

### Client
- `src/App.tsx` is the main SPA shell.
- React + TypeScript handles authentication state, data fetching, and tab navigation.
- Core views: dashboard, inventory, clients, suppliers, quotes, stock logs, calendar/reports.
- Uses local storage for session tokens and profile data.

### Server
- `server.ts` initializes Express and registers API route modules.
- API endpoints are grouped by domain:
  - `/api/auth`
  - `/api/products`
  - `/api/clients`
  - `/api/suppliers`
  - `/api/stock-logs`
  - `/api/quotes`
  - `/api/dashboard-stats`
  - `/api/gemini`
- Dev mode uses Vite middleware; production serves static files from `dist`.

### Data service
- `server/services/databaseService.ts` abstracts persistence.
- Primary storage: Firestore via REST endpoints.
- Fallback storage: `data.json` and shared ledger `data_shared.json`.
- Provides helper functions for Firestore serialization, document sync, and local backup.
- `getGemini()` initializes the Google GenAI client using `GEMINI_API_KEY`.

## Data model

- `Product` objects include SKU, pricing, units, low stock threshold, and location.
- `Client` objects contain customer business details and contact info.
- `Supplier` objects hold vendor details.
- `Quote` objects capture quote items, amounts, status, and client linkage.
- `StockLog` objects record inventory events with timestamps.

## Capabilities

- Inventory CRUD and product lifecycle tracking.
- Client and supplier management.
- Quote creation, status updates, and financial calculations.
- Stock movement logging and dashboard summaries.
- Session verification with token-based auth.
- Firestore-backed syncing with local persistence.
- AI integration entrypoint for Gemini-powered features.

## Deployment readiness

- Uses `npm run build` to compile frontend assets and bundle `server.ts`.
- Runs in production with `npm run start`.
- Requires valid Firestore and Gemini credentials for full feature set.
