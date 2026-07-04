import express, { Request, Response } from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Path to JSON persistent store
const DATA_FILE = path.join(process.cwd(), "data.json");

// Define basic structural types matching /src/types.ts
interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  description: string;
  price: number;
  cost: number;
  quantity: number;
  minStock: number;
  unit: string;
  supplierId: string;
  location: string;
  createdAt: string;
}

interface Client {
  id: string;
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
}

interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
}

interface QuoteItem {
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

interface Quote {
  id: string;
  quoteNumber: string;
  clientId: string;
  clientName: string;
  status: 'Draft' | 'Sent' | 'Accepted' | 'Declined';
  date: string;
  validUntil: string;
  items: QuoteItem[];
  subtotal: number;
  discount: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  notes: string;
  createdBy: string;
}

interface StockLog {
  id: string;
  productId: string;
  productName: string;
  change: number;
  type: 'IN' | 'OUT' | 'ADJUST';
  reason: string;
  timestamp: string;
}

interface ERPDatabase {
  products: Product[];
  clients: Client[];
  suppliers: Supplier[];
  quotes: Quote[];
  stockLogs: StockLog[];
}

// Default seed database
const INITIAL_DATABASE: ERPDatabase = {
  products: [
    {
      id: "prod-1",
      sku: "HF-TWL-001",
      name: "Luxury Bath Towel (700 GSM)",
      category: "Towels",
      description: "100% Egyptian Cotton luxury bath towel. Extremely soft and high absorbency.",
      price: 180,
      cost: 120,
      quantity: 450,
      minStock: 50,
      unit: "pcs",
      supplierId: "sup-1",
      location: "Warehouse A - Row 3",
      createdAt: "2026-06-01T10:00:00Z"
    },
    {
      id: "prod-2",
      sku: "HF-SLP-002",
      name: "Premium Closed-Toe Slippers",
      category: "Slippers",
      description: "Velvet padded, anti-slip rubber sole, customized for 5-star hotel comfort.",
      price: 35,
      cost: 20,
      quantity: 1200,
      minStock: 100,
      unit: "sets",
      supplierId: "sup-2",
      location: "Warehouse B - Row 1",
      createdAt: "2026-06-01T10:00:00Z"
    },
    {
      id: "prod-3",
      sku: "HF-AMN-003",
      name: "Lavender Hand & Body Wash (40ml)",
      category: "Guest Amenities",
      description: "Gentle natural botanical extracts in a biodegradable plastic miniature bottle.",
      price: 15,
      cost: 8,
      quantity: 3500,
      minStock: 500,
      unit: "pcs",
      supplierId: "sup-1",
      location: "Warehouse A - Row 5",
      createdAt: "2026-06-01T10:00:00Z"
    },
    {
      id: "prod-4",
      sku: "HF-AMN-004",
      name: "Bamboo Toothbrush & Dental Kit",
      category: "Guest Amenities",
      description: "Sustainably-sourced bamboo toothbrush with mint toothpaste in a recycled kraft box.",
      price: 22,
      cost: 12,
      quantity: 45, // low stock trigger
      minStock: 150,
      unit: "pcs",
      supplierId: "sup-1",
      location: "Warehouse A - Row 5",
      createdAt: "2026-06-02T11:00:00Z"
    },
    {
      id: "prod-5",
      sku: "HF-CHM-005",
      name: "Multi-Surface Sanitizer (5L Can)",
      category: "Cleaning Chemicals",
      description: "Hospital-grade commercial disinfectant concentrate. Dilutes up to 1:50.",
      price: 380,
      cost: 250,
      quantity: 80,
      minStock: 20,
      unit: "liters",
      supplierId: "sup-3",
      location: "Warehouse C - Chemical Yard",
      createdAt: "2026-06-03T09:00:00Z"
    },
    {
      id: "prod-6",
      sku: "HF-LIN-006",
      name: "King Bed Sheet (300 TC Percale)",
      category: "Bed Linen",
      description: "100% Combed Cotton percale weave. Crisp, durable luxury sheet.",
      price: 680,
      cost: 450,
      quantity: 120,
      minStock: 30,
      unit: "pcs",
      supplierId: "sup-2",
      location: "Warehouse B - Row 2",
      createdAt: "2026-06-05T14:00:00Z"
    }
  ],
  clients: [
    {
      id: "cli-1",
      companyName: "Sheraton Addis Luxury Collection",
      contactPerson: "Mastewal Abebe",
      email: "procurement@sheratonaddis.com",
      phone: "+251-11-517-1717",
      address: "Taitu St, Addis Ababa, Ethiopia"
    },
    {
      id: "cli-2",
      companyName: "Hilton Addis Ababa",
      contactPerson: "Helen Solomon",
      email: "helen.s@hiltonaddis.com",
      phone: "+251-11-551-8400",
      address: "Menelik II Ave, Addis Ababa, Ethiopia"
    },
    {
      id: "cli-3",
      companyName: "Skylight Hotel",
      contactPerson: "Yared Kebede",
      email: "purchasing@ethiopianskylighthotel.com",
      phone: "+251-11-681-8181",
      address: "Bole Road, Addis Ababa, Ethiopia"
    }
  ],
  suppliers: [
    {
      id: "sup-1",
      name: "Aura Amenity Manufacturers PLC",
      contactPerson: "Dereje Worku",
      email: "info@auramanufacturing.com",
      phone: "+251-11-440-2345"
    },
    {
      id: "sup-2",
      name: "Nile Cotton and Textile Mills",
      contactPerson: "Almaz Tesfaye",
      email: "sales@niletextiles.com",
      phone: "+251-11-320-9876"
    },
    {
      id: "sup-3",
      name: "Eco-Clean Chemicals Ethiopia",
      contactPerson: "Dr. Samuel Girma",
      email: "contact@ecocleanethiopia.com",
      phone: "+251-11-275-1122"
    }
  ],
  quotes: [
    {
      id: "q-1",
      quoteNumber: "HF-2026-0001",
      clientId: "cli-1",
      clientName: "Sheraton Addis Luxury Collection",
      status: "Accepted",
      date: "2026-06-10T12:00:00Z",
      validUntil: "2026-07-10T12:00:00Z",
      items: [
        {
          productId: "prod-1",
          productName: "Luxury Bath Towel (700 GSM)",
          sku: "HF-TWL-001",
          quantity: 200,
          unitPrice: 180,
          totalPrice: 36000
        },
        {
          productId: "prod-2",
          productName: "Premium Closed-Toe Slippers",
          sku: "HF-SLP-002",
          quantity: 500,
          unitPrice: 35,
          totalPrice: 17500
        }
      ],
      subtotal: 53500,
      discount: 1500,
      taxRate: 15,
      taxAmount: 7800,
      total: 59800,
      notes: "Delivered directly to Sheraton Housekeeping Department. Standard 30-day payment term.",
      createdBy: "Admin Agent"
    },
    {
      id: "q-2",
      quoteNumber: "HF-2026-0002",
      clientId: "cli-2",
      clientName: "Hilton Addis Ababa",
      status: "Draft",
      date: "2026-07-01T15:30:00Z",
      validUntil: "2026-08-01T15:30:00Z",
      items: [
        {
          productId: "prod-3",
          productName: "Lavender Hand & Body Wash (40ml)",
          sku: "HF-AMN-003",
          quantity: 2000,
          unitPrice: 15,
          totalPrice: 30000
        },
        {
          productId: "prod-4",
          productName: "Bamboo Toothbrush & Dental Kit",
          sku: "HF-AMN-004",
          quantity: 1000,
          unitPrice: 22,
          totalPrice: 22000
        }
      ],
      subtotal: 52000,
      discount: 0,
      taxRate: 15,
      taxAmount: 7800,
      total: 59800,
      notes: "Pending confirmation from Hilton Finance director.",
      createdBy: "Sales Rep Helen"
    }
  ],
  stockLogs: [
    {
      id: "log-1",
      productId: "prod-1",
      productName: "Luxury Bath Towel (700 GSM)",
      change: 500,
      type: "IN",
      reason: "Initial purchase receipt from Nile Cotton",
      timestamp: "2026-06-01T10:05:00Z"
    },
    {
      id: "log-2",
      productId: "prod-1",
      productName: "Luxury Bath Towel (700 GSM)",
      change: -50,
      type: "OUT",
      reason: "Sample delivery to Skylight Hotel",
      timestamp: "2026-06-15T08:30:00Z"
    }
  ]
};

let dbCache: ERPDatabase = INITIAL_DATABASE;
let isFirestoreConnected = false;

// Initialize Firestore on startup
async function initFirestore() {
  try {
    const { Firestore } = await import("@google-cloud/firestore");
    const firestore = new Firestore({
      projectId: "gen-lang-client-0835699691",
      databaseId: "ai-studio-hagsfloraerp-5de83cc5-2047-481e-abeb-8b898fc68010"
    });

    const productsColl = firestore.collection("products");
    const snapshot = await productsColl.limit(1).get();

    if (snapshot.empty) {
      console.log("Firestore is empty. Seeding INITIAL_DATABASE to Firestore...");
      // Seed all collections
      for (const p of INITIAL_DATABASE.products) {
        await firestore.collection("products").doc(p.id).set(p);
      }
      for (const c of INITIAL_DATABASE.clients) {
        await firestore.collection("clients").doc(c.id).set(c);
      }
      for (const s of INITIAL_DATABASE.suppliers) {
        await firestore.collection("suppliers").doc(s.id).set(s);
      }
      for (const q of INITIAL_DATABASE.quotes) {
        await firestore.collection("quotes").doc(q.id).set(q);
      }
      for (const log of INITIAL_DATABASE.stockLogs) {
        await firestore.collection("stockLogs").doc(log.id).set(log);
      }
      console.log("Seeding complete!");
      dbCache = JSON.parse(JSON.stringify(INITIAL_DATABASE));
    } else {
      console.log("Firestore contains data. Loading cache from Firestore...");
      const productsSnap = await firestore.collection("products").get();
      const clientsSnap = await firestore.collection("clients").get();
      const suppliersSnap = await firestore.collection("suppliers").get();
      const quotesSnap = await firestore.collection("quotes").get();
      const stockLogsSnap = await firestore.collection("stockLogs").get();

      const products: Product[] = [];
      productsSnap.forEach(doc => products.push(doc.data() as Product));

      const clients: Client[] = [];
      clientsSnap.forEach(doc => clients.push(doc.data() as Client));

      const suppliers: Supplier[] = [];
      suppliersSnap.forEach(doc => suppliers.push(doc.data() as Supplier));

      const quotes: Quote[] = [];
      quotesSnap.forEach(doc => quotes.push(doc.data() as Quote));

      const stockLogs: StockLog[] = [];
      stockLogsSnap.forEach(doc => stockLogs.push(doc.data() as StockLog));

      // Sort logs desc
      stockLogs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

      dbCache = { products, clients, suppliers, quotes, stockLogs };
      console.log(`Firestore data loaded successfully: ${products.length} products, ${quotes.length} quotes.`);
    }
    isFirestoreConnected = true;

    // Save a local cache copy as backup
    fs.writeFileSync(DATA_FILE, JSON.stringify(dbCache, null, 2));
  } catch (error) {
    console.error("Failed to initialize or read from Firestore. Falling back to local file...", error);
    if (fs.existsSync(DATA_FILE)) {
      try {
        dbCache = JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
      } catch (err) {
        dbCache = INITIAL_DATABASE;
      }
    } else {
      dbCache = INITIAL_DATABASE;
    }
  }
}

function getDB(): ERPDatabase {
  return dbCache;
}

function saveDB(db: ERPDatabase) {
  dbCache = db;
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
  } catch (error) {
    console.error("Error writing local backup data file", error);
  }
}

// Background Firestore sync helpers
function syncDocToFirestore(collection: string, docId: string, data: any) {
  import("@google-cloud/firestore")
    .then(({ Firestore }) => {
      const firestore = new Firestore({
        projectId: "gen-lang-client-0835699691",
        databaseId: "ai-studio-hagsfloraerp-5de83cc5-2047-481e-abeb-8b898fc68010"
      });
      return firestore.collection(collection).doc(docId).set(data);
    })
    .catch(err => {
      console.error(`Async Firestore sync failure on collection ${collection}, doc ${docId}:`, err);
    });
}

function syncDocDeleteFromFirestore(collection: string, docId: string) {
  import("@google-cloud/firestore")
    .then(({ Firestore }) => {
      const firestore = new Firestore({
        projectId: "gen-lang-client-0835699691",
        databaseId: "ai-studio-hagsfloraerp-5de83cc5-2047-481e-abeb-8b898fc68010"
      });
      return firestore.collection(collection).doc(docId).delete();
    })
    .catch(err => {
      console.error(`Async Firestore delete failure on collection ${collection}, doc ${docId}:`, err);
    });
}

// Lazy Gemini API initialization to prevent startup crash if GEMINI_API_KEY is not defined yet
let geminiClient: GoogleGenAI | null = null;

function getGemini(): GoogleGenAI {
  if (!geminiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY is not set. Please add it in Settings > Secrets.");
    }
    geminiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        }
      }
    });
  }
  return geminiClient;
}

// ----------------------------------------------------
// REST APIs
// ----------------------------------------------------

// 1. Dashboard Statistics
app.get("/api/dashboard-stats", (req: Request, res: Response) => {
  const db = getDB();
  const totalProducts = db.products.length;
  const lowStockItems = db.products.filter(p => p.quantity <= p.minStock).length;
  const totalQuotes = db.quotes.length;
  
  const quoteValueAccepted = db.quotes
    .filter(q => q.status === "Accepted")
    .reduce((sum, q) => sum + q.total, 0);
    
  const quoteValuePending = db.quotes
    .filter(q => q.status === "Draft" || q.status === "Sent")
    .reduce((sum, q) => sum + q.total, 0);

  res.json({
    totalProducts,
    lowStockItems,
    totalQuotes,
    quoteValueAccepted,
    quoteValuePending
  });
});

// 2. Products API
app.get("/api/products", (req: Request, res: Response) => {
  const db = getDB();
  res.json(db.products);
});

app.post("/api/products", (req: Request, res: Response) => {
  const db = getDB();
  const newProduct: Product = {
    id: `prod-${Date.now()}`,
    createdAt: new Date().toISOString(),
    ...req.body
  };
  
  db.products.push(newProduct);
  
  // Create an automatic adjustment log
  const log: StockLog = {
    id: `log-${Date.now()}`,
    productId: newProduct.id,
    productName: newProduct.name,
    change: newProduct.quantity,
    type: "IN",
    reason: "New product created",
    timestamp: new Date().toISOString()
  };
  db.stockLogs.unshift(log);
  
  saveDB(db);
  syncDocToFirestore("products", newProduct.id, newProduct);
  syncDocToFirestore("stockLogs", log.id, log);
  res.status(201).json(newProduct);
});

app.put("/api/products/:id", (req: Request, res: Response) => {
  const db = getDB();
  const index = db.products.findIndex(p => p.id === req.params.id);
  if (index === -1) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  
  const original = db.products[index];
  const updated: Product = {
    ...original,
    ...req.body,
    id: original.id, // protect id
    createdAt: original.createdAt // protect timestamp
  };

  // If quantity was explicitly adjusted via product update
  let log: StockLog | null = null;
  if (req.body.quantity !== undefined && req.body.quantity !== original.quantity) {
    const diff = req.body.quantity - original.quantity;
    log = {
      id: `log-${Date.now()}`,
      productId: original.id,
      productName: original.name,
      change: diff,
      type: diff > 0 ? "IN" : "OUT",
      reason: req.body.reason || "Manual stock adjustment",
      timestamp: new Date().toISOString()
    };
    db.stockLogs.unshift(log);
  }

  db.products[index] = updated;
  saveDB(db);
  syncDocToFirestore("products", updated.id, updated);
  if (log) {
    syncDocToFirestore("stockLogs", log.id, log);
  }
  res.json(updated);
});

app.delete("/api/products/:id", (req: Request, res: Response) => {
  const db = getDB();
  const initialLen = db.products.length;
  db.products = db.products.filter(p => p.id !== req.params.id);
  if (db.products.length === initialLen) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  saveDB(db);
  syncDocDeleteFromFirestore("products", req.params.id);
  res.json({ success: true, message: "Product deleted" });
});

// Stock Adjust direct Endpoint
app.post("/api/products/stock-adjust", (req: Request, res: Response) => {
  const { productId, change, reason, type } = req.body;
  const db = getDB();
  const product = db.products.find(p => p.id === productId);
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  
  if (product.quantity + change < 0) {
    res.status(400).json({ error: "Operation blocked: Adjusted stock cannot be negative. Insufficient inventory available." });
    return;
  }
  
  product.quantity += change;

  const log: StockLog = {
    id: `log-${Date.now()}`,
    productId,
    productName: product.name,
    change,
    type: type || (change > 0 ? "IN" : "OUT"),
    reason: reason || "Manual adjustment",
    timestamp: new Date().toISOString()
  };
  
  db.stockLogs.unshift(log);
  saveDB(db);
  syncDocToFirestore("products", product.id, product);
  syncDocToFirestore("stockLogs", log.id, log);
  res.json({ product, log });
});

// 3. Clients API
app.get("/api/clients", (req: Request, res: Response) => {
  const db = getDB();
  res.json(db.clients);
});

app.post("/api/clients", (req: Request, res: Response) => {
  const db = getDB();
  const newClient: Client = {
    id: `cli-${Date.now()}`,
    ...req.body
  };
  db.clients.push(newClient);
  saveDB(db);
  syncDocToFirestore("clients", newClient.id, newClient);
  res.status(201).json(newClient);
});

// 4. Suppliers API
app.get("/api/suppliers", (req: Request, res: Response) => {
  const db = getDB();
  res.json(db.suppliers);
});

app.post("/api/suppliers", (req: Request, res: Response) => {
  const db = getDB();
  const newSupplier: Supplier = {
    id: `sup-${Date.now()}`,
    ...req.body
  };
  db.suppliers.push(newSupplier);
  saveDB(db);
  syncDocToFirestore("suppliers", newSupplier.id, newSupplier);
  res.status(201).json(newSupplier);
});

// 5. Stock Logs API
app.get("/api/stock-logs", (req: Request, res: Response) => {
  const db = getDB();
  res.json(db.stockLogs);
});

// 6. Quotes API
app.get("/api/quotes", (req: Request, res: Response) => {
  const db = getDB();
  res.json(db.quotes);
});

app.post("/api/quotes", (req: Request, res: Response) => {
  const db = getDB();
  
  // Generate Quotation Number HF-YEAR-XXXX
  const year = new Date().getFullYear();
  const nextNum = String(db.quotes.length + 1).padStart(4, "0");
  const quoteNumber = `HF-${year}-${nextNum}`;

  const newQuote: Quote = {
    id: `q-${Date.now()}`,
    status: req.body.status || "Draft",
    date: req.body.date || new Date().toISOString(),
    validUntil: req.body.validUntil || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    createdBy: req.body.createdBy || "ERP System",
    ...req.body,
    quoteNumber // enforce generated number
  };

  // If quote is already accepted upon creation, reduce the inventory stock
  if (newQuote.status === "Accepted") {
    // Verify sufficient stock exists for all items
    for (const item of newQuote.items) {
      const product = db.products.find(p => p.id === item.productId || p.sku === item.sku);
      if (!product) {
        res.status(400).json({ error: `Product "${item.productName}" was not found in the catalog.` });
        return;
      }
      if (item.quantity > product.quantity) {
        res.status(400).json({ 
          error: `Insufficient stock for "${product.name}". Requested: ${item.quantity} ${product.unit}, In stock: ${product.quantity} ${product.unit}.` 
        });
        return;
      }
    }

    newQuote.items.forEach(item => {
      const product = db.products.find(p => p.id === item.productId || p.sku === item.sku);
      if (product) {
        product.quantity -= item.quantity;
        if (product.quantity < 0) product.quantity = 0;
        
        // Log stock output
        db.stockLogs.unshift({
          id: `log-${Date.now()}-${item.productId}`,
          productId: product.id,
          productName: product.name,
          change: -item.quantity,
          type: "OUT",
          reason: `Quotation ${quoteNumber} accepted`,
          timestamp: new Date().toISOString()
        });
      }
    });
  }

  db.quotes.unshift(newQuote);
  saveDB(db);
  syncDocToFirestore("quotes", newQuote.id, newQuote);
  
  // Sync products and logs updated inside
  if (newQuote.status === "Accepted") {
    newQuote.items.forEach(item => {
      const product = db.products.find(p => p.id === item.productId || p.sku === item.sku);
      if (product) {
        syncDocToFirestore("products", product.id, product);
        const logId = `log-${Date.now()}-${item.productId}`;
        const log = db.stockLogs.find(l => l.id === logId);
        if (log) syncDocToFirestore("stockLogs", log.id, log);
      }
    });
  }
  res.status(201).json(newQuote);
});

app.put("/api/quotes/:id", (req: Request, res: Response) => {
  const db = getDB();
  const index = db.quotes.findIndex(q => q.id === req.params.id);
  if (index === -1) {
    res.status(404).json({ error: "Quotation not found" });
    return;
  }
  
  const original = db.quotes[index];
  const updated: Quote = {
    ...original,
    ...req.body,
    id: original.id, // protect id
    quoteNumber: original.quoteNumber // protect quoteNumber
  };

  // Handle stock reservation transitions (e.g. Draft/Sent -> Accepted)
  if (updated.status === "Accepted" && original.status !== "Accepted") {
    // Verify sufficient stock exists for all items
    for (const item of updated.items) {
      const product = db.products.find(p => p.id === item.productId || p.sku === item.sku);
      if (!product) {
        res.status(400).json({ error: `Product "${item.productName}" was not found in the catalog.` });
        return;
      }
      if (item.quantity > product.quantity) {
        res.status(400).json({ 
          error: `Insufficient stock for "${product.name}". Requested: ${item.quantity} ${product.unit}, In stock: ${product.quantity} ${product.unit}.` 
        });
        return;
      }
    }

    // Subtract from inventory
    updated.items.forEach(item => {
      const product = db.products.find(p => p.id === item.productId || p.sku === item.sku);
      if (product) {
        product.quantity -= item.quantity;
        if (product.quantity < 0) product.quantity = 0;
        
        db.stockLogs.unshift({
          id: `log-${Date.now()}-${item.productId}`,
          productId: product.id,
          productName: product.name,
          change: -item.quantity,
          type: "OUT",
          reason: `Quotation ${original.quoteNumber} accepted & stock dispatched`,
          timestamp: new Date().toISOString()
        });
      }
    });
  } else if (original.status === "Accepted" && updated.status !== "Accepted") {
    // Revert inventory subtraction if changed from Accepted back to Draft/Sent/Declined
    updated.items.forEach(item => {
      const product = db.products.find(p => p.id === item.productId || p.sku === item.sku);
      if (product) {
        product.quantity += item.quantity;
        
        db.stockLogs.unshift({
          id: `log-${Date.now()}-${item.productId}`,
          productId: product.id,
          productName: product.name,
          change: item.quantity,
          type: "IN",
          reason: `Quotation ${original.quoteNumber} status changed back from Accepted`,
          timestamp: new Date().toISOString()
        });
      }
    });
  }

  db.quotes[index] = updated;
  saveDB(db);
  syncDocToFirestore("quotes", updated.id, updated);
  
  // Sync products and logs updated inside
  if (updated.status === "Accepted" && original.status !== "Accepted") {
    updated.items.forEach(item => {
      const product = db.products.find(p => p.id === item.productId || p.sku === item.sku);
      if (product) {
        syncDocToFirestore("products", product.id, product);
        const logId = `log-${Date.now()}-${item.productId}`;
        const log = db.stockLogs.find(l => l.id === logId);
        if (log) syncDocToFirestore("stockLogs", log.id, log);
      }
    });
  } else if (original.status === "Accepted" && updated.status !== "Accepted") {
    updated.items.forEach(item => {
      const product = db.products.find(p => p.id === item.productId || p.sku === item.sku);
      if (product) {
        syncDocToFirestore("products", product.id, product);
        const logId = `log-${Date.now()}-${item.productId}`;
        const log = db.stockLogs.find(l => l.id === logId);
        if (log) syncDocToFirestore("stockLogs", log.id, log);
      }
    });
  }
  res.json(updated);
});

// 7. Gemini AI ERP Assist Endpoint
app.post("/api/gemini/assist", async (req: Request, res: Response) => {
  try {
    const { prompt, type } = req.body;
    if (!prompt) {
      res.status(400).json({ error: "Prompt is required" });
      return;
    }

    const ai = getGemini();
    const db = getDB();

    if (type === "quotation") {
      // Prompt for parsing emails or requests into structured Quotes
      const productListStr = db.products.map(p => `- [SKU: ${p.sku}] ${p.name} (Unit price: ${p.price} ETB, Category: ${p.category})`).join("\n");
      const clientListStr = db.clients.map(c => `- [ID: ${c.id}] ${c.companyName} (${c.contactPerson})`).join("\n");

      const systemInstruction = `You are the lead sales assistant at Hags Flora Hotel Amenities and Supplies PLC.
Your goal is to parse unstructured text (such as customer emails, order requests, or verbal notes) and generate a clean, highly structured JSON draft for a sales quotation.

Here is the current registered client list of hotels:
${clientListStr}

Here is the catalog of products we offer:
${productListStr}

If a customer mentions a hotel or procurement contact, search the client list and return the correct 'clientId' and 'clientName'. If not found, guess or leave empty.
For the requested products, analyze the description and map them to the best matching registered product SKU.
If the customer asks for a product that doesn't map to our catalog, include it anyway with a new SKU starting with HF-NEW-XXX and a estimated reasonable price, but mark it clearly in notes.
VAT (tax) rate is 15% (standard in Ethiopia).

You MUST return ONLY a JSON response matching the following schema.
No markdown wrappers like \`\`\`json outside of standard JSON output, do not include any explanatory conversational text.

Schema:
{
  "clientName": "Name of client hotel or company parsed",
  "clientId": "clientId from the client list if matching, otherwise leave empty or use closest",
  "notes": "Any relevant customer terms, special shipping requests, or explanations of item matching",
  "items": [
    {
      "productId": "prod-x (or empty if new)",
      "productName": "Registered name of product",
      "sku": "Registered SKU",
      "quantity": 100, (parsed integer)
      "unitPrice": 123 (matching unit price or estimated)
    }
  ]
}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              clientName: { type: Type.STRING },
              clientId: { type: Type.STRING },
              notes: { type: Type.STRING },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    productId: { type: Type.STRING },
                    productName: { type: Type.STRING },
                    sku: { type: Type.STRING },
                    quantity: { type: Type.INTEGER },
                    unitPrice: { type: Type.NUMBER }
                  },
                  required: ["productName", "sku", "quantity", "unitPrice"]
                }
              }
            },
            required: ["clientName", "items", "notes"]
          }
        }
      });

      const text = response.text || "{}";
      const parsed = JSON.parse(text);
      res.json(parsed);

    } else if (type === "description") {
      // Prompt for generating high-quality commercial description for hotel amenities
      const systemInstruction = `You are a professional copywriter for premium hospitality products. 
Create an elegant, appealing, and professional commercial description (80-120 words) for a hotel amenity product based on its name and key features. Highlight the quality, guest comfort, and suitability for high-end boutique hotels or 5-star properties.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: { systemInstruction }
      });

      res.json({ description: response.text?.trim() });
    } else {
      res.status(400).json({ error: "Invalid type specified" });
    }

  } catch (error: any) {
    console.error("Gemini assistant error:", error);
    res.status(500).json({ 
      error: error.message || "Failed to call Gemini AI Assistant",
      help: "Ensure GEMINI_API_KEY is configured in your Settings secrets." 
    });
  }
});

// ----------------------------------------------------
// Setup Vite dev server middleware in dev mode
// ----------------------------------------------------
async function startServer() {
  // Initialize Firestore database connections and load data
  await initFirestore();

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production static files serving
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Hags Flora ERP server running on http://localhost:${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
  });
}

startServer();
