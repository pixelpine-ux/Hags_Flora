<div align="center">
<img width="1200" height="475" alt="Hags Flora ERP Banner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Hags Flora ERP

**Intelligent Enterprise Resource Planning for Modern Trade Operations**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Firebase](https://img.shields.io/badge/Firebase-Cloud-orange?logo=firebase)](https://firebase.google.com/)
[![Tailwind](https://img.shields.io/badge/Tailwind-4.1-38B2AC?logo=tailwind-css)](https://tailwindcss.com/)

---

## 📋 Current Capabilities

Hags Flora ERP is a production-ready, full-stack enterprise resource planning system built for sales-driven organizations that need to manage inventory, clients, quotations, and stock logistics in real-time.

### ✅ Core Features

#### 🔐 **Authentication & Security**
- Passcode-protected workspace with session management
- Persistent user profiles with corporate credentials (TIN, Office Address)
- Secure local token-based authentication with auto-verification
- User profile management with complete audit trail

#### 📦 **Inventory Management**
- Complete product lifecycle management (SKU, category, cost, pricing)
- Multi-unit support (pcs, boxes, sets, kg, liters, rolls, packs)
- Warehouse location tracking per product
- Low stock threshold monitoring with instant alerts
- Quick stock adjustment actions (IN/OUT/ADJUST)
- Automatic stock log generation with timestamps

#### 👥 **Client & Supplier Relations**
- Client database with company details, contacts, and TIN
- Supplier onboarding with contact information
- Relationship mapping between products and suppliers

#### 💼 **Quotation & Sales Flow**
- Professional quote generation with line items
- Automatic calculation: subtotal, tax, discount, total
- Quote lifecycle: Draft → Sent → Accepted/Declined
- Quote-to-client linking with customer history
- Validity period tracking

#### 📊 **Dashboard & Analytics**
- Real-time statistics (products, quotes, stock levels)
- Low stock count with instant notification badges
- Pending quotation tracking
- System-wide activity alerts
- Visual stock movement indicators

#### 📅 **Calendar & Reports**
- Historical stock movement calendar
- Quote timeline with status indicators
- Audit-ready event logging

#### 🤖 **AI Integration Layer**
- Google Gemini API integration ready
- AI routes configured for intelligent automation
- Foundation for predictive analytics and smart recommendations

#### ☁️ **Data Persistence**
- Google Firestore cloud database with real-time sync
- Automatic local JSON backup fallback
- Cross-device data synchronization
- Offline-first architecture with graceful degradation
- Shared ledger database for team collaboration

---

## 🏗️ Architecture

Hags Flora ERP follows a modern monolith architecture optimized for rapid deployment and maintainability.

```
┌─────────────────────────────────────────────────────────────┐
│                        Client Layer                          │
│                    React 19 + TypeScript                     │
│         Tailwind CSS, Motion (Framer Motion), Recharts      │
└───────────────────────────┬─────────────────────────────────┘
                            │ HTTPS/REST API
┌───────────────────────────▼─────────────────────────────────┐
│                    Express.js Backend                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │   Auth       │  │   Products   │  │   Quotes         │  │
│  │   Routes     │  │   Routes     │  │   Routes         │  │
│  ├──────────────┤  ├──────────────┤  ├──────────────────┤  │
│  │   Clients    │  │  Suppliers   │  │   Stock Logs     │  │
│  │   Routes     │  │   Routes     │  │   Routes         │  │
│  ├──────────────┤  ├──────────────┤  ├──────────────────┤  │
│  │  Dashboard   │  │   Gemini     │  │   Database       │  │
│  │   Routes     │  │   Routes     │  │   Service        │  │
│  └──────────────┘  └──────────────┘  └──────────────────┘  │
└───────────────────────────┬─────────────────────────────────┘
                            │
          ┌─────────────────┼─────────────────┐
          │                 │                 │
┌─────────▼─────────┐ ┌──────▼──────┐ ┌──────▼──────────┐
│  Google Firestore │ │ Local JSON  │ │  Gemini API     │
│   (Primary DB)    │ │  (Fallback) │ │  (AI Features)  │
└───────────────────┘ └─────────────┘ └─────────────────┘
```

### Technology Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| **Frontend** | React 19, TypeScript | UI & interactivity |
| **Styling** | Tailwind CSS v4 | Design system |
| **Animations** | Motion (Framer Motion) | Smooth transitions |
| **Charts** | Recharts | Data visualization |
| **Backend** | Express.js | REST API server |
| **Database** | Google Firestore | Cloud persistence |
| **Runtime** | Node.js + Vite | Dev/build tooling |
| **AI** | Google GenAI SDK | Intelligent automation |
| **Icons** | Lucide React | Iconography |

### Key Design Patterns

- **Modular Monolith**: Controllers, routes, services in separate directories
- **Service Layer**: Database abstraction with Firestore REST API + local fallback
- **Token-based Auth**: Bearer token authentication with session verification
- **Responsive SPA**: Server-side rendering via Vite middleware with SPA fallback
- **Component Composition**: Dashboard → Tab-based view routing with shared state

---

## 🚀 Quick Start

### Prerequisites
- Node.js ≥ 18.x
- npm or yarn
- Google Gemini API key
- Firebase project with Firestore enabled

### Installation

```bash
# Clone repository
git clone https://github.com/pixelpine-ux/Hags_Flora.git
cd Hags_Flora

# Install dependencies
npm install

# Configure environment
cp .env.example .env.local
# Add your credentials in .env.local

# Start development server
npm run dev
```

### Environment Variables

Create a `.env.local` file with:

```env
# Gemini API (required for AI features)
GEMINI_API_KEY=your_gemini_api_key

# Firebase (optional - falls back to local JSON)
FIREBASE_API_KEY="AIzaSyBE5W56woFePr3_7-he2oeWnZU2BfOd8p0"
FIREBASE_PROJECT_ID="gen-lang-client-0835699691"
FIREBASE_DATABASE_ID=(default)
```

### Build & Deploy

```bash
# Production build
npm run build

# Start production server
npm run start
```

---

## 🔮 Future Roadmap

### Phase 1: Enhanced Intelligence (Q3 2025)
- [ ] **Gemini-Powered Insights**
  - Natural language inventory queries: "Show me low-stock electronics"
  - AI-generated sales reports with strategic recommendations
  - Automated quote suggestions based on client history

- [ ] **Advanced Analytics**
  - Sales trends dashboard with Recharts integration
  - Profit margin analysis per product/category
  - Supplier performance scoring

- [ ] **Multi-User Collaboration**
  - Role-based access control (Admin, Sales, Inventory, Viewer)
  - User activity audit logs with Firestore
  - Team-specific notification channels

### Phase 2: Automation & Integration (Q4 2025)
- [ ] **Automated Workflows**
  - Auto-generate invoices from accepted quotes
  - Low-stock reorder reminders via email/SMS
  - Scheduled report generation & distribution

- [ ] **External Integrations**
  - WhatsApp Business API for quote delivery
  - Email service (SendGrid/Resend) for professional correspondence
  - Accounting software sync (QuickBooks/Zoho)

- [ ] **Barcode & Scanning**
  - Generate product QR/barcodes
  - Mobile scanner support for stock adjustments
  - POS integration readiness

### Phase 3: Scale & Extend (Q1 2026)
- [ ] **Multi-Branch Support**
  - Branch-wise inventory tracking
  - Inter-branch stock transfers
  - Centralized vs. decentralized data modes

- [ ] **Mobile Applications**
  - React Native companion app for field sales
  - Offline-first mobile experience
  - Push notifications for critical alerts

- [ ] **Marketplace Ecosystem**
  - Supplier portal for direct inventory updates
  - Client-facing order portal
  - Public API for third-party integrations

### Phase 4: Enterprise Ready (Q2 2026+)
- [ ] **Advanced Security**
  - OAuth 2.0 / OpenID Connect
  - Two-factor authentication (2FA)
  - IP whitelisting and audit trails

- [ ] **Compliance & Localization**
  - Ethiopian Revenue Authority (ERA) tax compliance
  - Multi-currency support (ETB, USD, EUR)
  - Local language interfaces (Amharic, Afaan Oromo)

- [ ] **AI Agents**
  - Autonomous inventory optimization agent
  - Customer behavior prediction
  - Dynamic pricing suggestions

---

## 🌐 Recommended Hosting Platforms

Hags Flora ERP is designed to be platform-agnostic. Here are the best free-tier hosting options ranked by fit:

### 1. **Firebase Hosting + Cloud Functions** ⭐ **Top Pick**
**Why**: The app already uses Firestore. Firebase Hosting serves the SPA frontend, while Cloud Functions host the Express backend. Zero-config integration with existing Firebase project.

**Free Tier**:
- 10 GB storage, 10 GB/month bandwidth
- 125k Cloud Function invocations/month
- 50k Firestore reads/day, 20k writes/day

**Deploy Steps**:
```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login
firebase login

# Initialize
firebase init hosting && firebase init functions

# Deploy
firebase deploy
```

### 2. **Vercel**
**Why**: Excellent for Next.js but supports custom Express servers. Great DX with Git integration.

**Free Tier**:
- 100 GB bandwidth/month
- Unlimited serverless functions (with duration limits)
- Automatic HTTPS & CDN

**Consideration**: Requires adapting server to Vercel's serverless functions model.

### 3. **Render**
**Why**: True free tier for web services. Keeps your Express server as-is.

**Free Tier**:
- 512 MB RAM, 0.1 CPU
- 100 GB bandwidth/month
- Free SSL

**Limitation**: Spins down after 15 min inactivity (cold starts).

### 4. **Railway.dev**
**Why**: Simple Git-based deployment with generous free tier for active projects.

**Free Tier**:
- $5/month credit forever
- 512 MB RAM
- 1 GB storage

### 5. **Fly.io**
**Why**: Global edge deployment with Firestore proximity.

**Free Tier**:
- 3 shared-cpu-1x VMs
- 160 MB RAM each
- 3 GB persistent storage

### 6. **Cloudflare Pages + Workers**
**Why**: Zero egress costs, global edge network.

**Free Tier**:
- Unlimited bandwidth (paid after 10M requests on Workers)
- 500 builds/month
- Built-in DDoS protection

**Recommendation**: Start with **Firebase** since your infrastructure is already Firebase-native. Migrate to Render or Railway if you outgrow Firebase's free tier.

---

## 🎨 Design System

Hags Flora ERP uses a custom "Natural" design language inspired by organic forms.

### Color Palette

| Role | Color | Hex |
|------|-------|-----|
| **Primary** | Natural Primary | `#3E6B4E` |
| **Accent** | Natural Accent | `#E89F71` |
| **Background** | Natural BG | `#F5F0E8` |
| **Dark** | Natural Dark | `#2C2C2C` |
| **Border** | Natural Border | `#E0DCD4` |
| **Light** | Natural Light | `#Faf8F4` |

### Typography
- **Headings**: `font-serif` (Playfair Display)
- **Body**: `font-sans` (system sans-serif)
- **Mono**: `font-mono` (system monospace)

### Spacing
- Standard border radius: `rounded-2xl` (16px), `rounded-full` (generic)
- Generous padding: `p-8`, `px-8`
- Micro spacing: `gap-3`, `gap-4`

---

## 🔒 Production Readiness

### Current Security Posture

| Aspect | Status | Notes |
|--------|--------|-------|
| **Firestore Rules** | ⚠️ **Open** | `allow read, write: if true` — restrict in production |
| **Authentication** | ⚠️ **Basic** | Passcode gate — upgrade to Firebase Auth |
| **Environment Variables** | ✅ **Configured** | Uses dotenv with gitignored .env.local |
| **Session Tokens** | ⚠️ **Client-stored** | Move to HTTP-only cookies for XSS protection |
| **Input Validation** | ⚠️ **Partial** | Add express-validator for production hardening |

### Pre-Deployment Checklist

- [ ] Update `firestore.rules` from open access to authenticated-only
- [ ] Enable Firebase Authentication (Email/Password or Google)
- [ ] Set `SESSION_SECRET` in environment
- [ ] Configure CORS origins explicitly
- [ ] Enable rate limiting on API routes
- [ ] Set up error monitoring (Sentry/Firebase Crashlytics)
- [ ] Configure backup strategy for Firestore
- [ ] Enable Cloud Logging & Monitoring
- [ ] Set up custom domain with SSL
- [ ] Configure `robots.txt` and SEO meta tags

---

## 📊 Database Schema

### Collections

**products**
```typescript
{
  id: string,
  sku: string,
  name: string,
  category: string,
  description: string,
  price: number,
  cost: number,
  quantity: number,
  minStock: number,
  unit: ProductUnit,
  supplierId: string,
  location: string,
  createdAt: ISOString
}
```

**clients**
```typescript
{
  id: string,
  companyName: string,
  contactPerson: string,
  email: string,
  phone: string,
  address: string,
  tin: string
}
```

**suppliers**
```typescript
{
  id: string,
  name: string,
  contactPerson: string,
  email: string,
  phone: string
}
```

**quotes**
```typescript
{
  id: string,
  quoteNumber: string,
  clientId: string,
  clientName: string,
  status: QuoteStatus, // Draft | Sent | Accepted | Declined
  date: ISOString,
  validUntil: ISOString,
  items: QuoteItem[],
  subtotal: number,
  discount: number,
  taxRate: number,
  taxAmount: number,
  total: number,
  notes: string,
  createdBy: string
}
```

**stockLogs**
```typescript
{
  id: string,
  productId: string,
  productName: string,
  change: number, // +IN or -OUT
  type: 'IN' | 'OUT' | 'ADJUST',
  reason: string,
  timestamp: ISOString
}
```

**user_databases** (shared ledger)
```typescript
{
  id: "company_shared_ledger",
  products: Product[],
  clients: Client[],
  suppliers: Supplier[],
  quotes: Quote[],
  stockLogs: StockLog[]
}
```

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Code Style
- TypeScript strict mode enforced
- ESLint + Prettier configuration (run `npm run lint`)
- Conventional commits recommended

---

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 📞 Contact

**Hags Flora ERP**  
📍 Bole Sub City, Addis Ababa, Ethiopia  
📧 iammastewal@gmail.com  
🔗 [GitHub Repository](https://github.com/pixelpine-ux/Hags_Flora)

---

<div align="center">
Built with ❤️ for efficient trade operations.
</div>