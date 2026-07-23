# Hags Flora ERP

A compact full-stack ERP for inventory, quotations, stock control, and AI-assisted business workflows.

## What it does

- Manages products, clients, suppliers, stock movements, and quotations.
- Protects access with passcode/session verification.
- Syncs data with Google Firestore and keeps a local JSON fallback.
- Supports an AI integration layer via Google Gemini.
- Provides real-time dashboards and stock alerts.

## Core capabilities

- Inventory management: SKU, category, unit types, warehouse locations, pricing, low-stock alerts.
- Client and supplier records: business profiles, contacts, TIN, address.
- Quotation flow: create quote line items, calculate subtotal/tax/discount/total, track status.
- Stock logs: record inventory in/out/adjust actions with timestamps.
- Dashboard: summary metrics, low stock warnings, pending quote tracking.
- AI readiness: Gemini route and service are configured for future intelligence features.

## Architecture at a glance

- Frontend: React 19 + TypeScript, Vite, Tailwind CSS.
- Backend: Express.js with modular routes and controllers.
- Data: Firestore REST API primary storage, local `data.json` backup, shared ledger fallback.
- AI: Google GenAI client initialized from `GEMINI_API_KEY`.

## Quick start

Install dependencies:

```bash
npm install
```

Start development server:

```bash
npm run dev
```

Build for production:

```bash
npm run build
npm run start
```

## Required environment

Create a `.env.local` file or use environment variables:

```env
GEMINI_API_KEY=your_gemini_api_key
FIREBASE_API_KEY=your_firebase_api_key
FIREBASE_PROJECT_ID=your_firebase_project_id
FIREBASE_DATABASE_ID=(default)
```

## Notes

- The project uses `server.ts` as the Express entrypoint and `src/App.tsx` for the main SPA.
- In development, Vite middleware serves the client bundle.
- In production, built assets are served from `dist`.
