import fs from "fs";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import { Product, Client, Supplier, Quote, StockLog } from "../../src/types.js";
import { ERPDatabase } from "../types.js";

const DATA_FILE = path.join(process.cwd(), "data.json");

export const INITIAL_DATABASE: ERPDatabase = {
  products: [],
  clients: [],
  suppliers: [],
  quotes: [],
  stockLogs: []
};

let dbCache: ERPDatabase = INITIAL_DATABASE;
let isFirestoreConnected = false;

function isValidFirestoreConfig(config: any): config is { projectId: string; firestoreDatabaseId: string; apiKey: string } {
  return !!config && typeof config.projectId === "string" && config.projectId.trim() !== "" && typeof config.apiKey === "string" && config.apiKey.trim() !== "" && typeof config.firestoreDatabaseId === "string" && config.firestoreDatabaseId.trim() !== "";
}

// Read firebase-applet-config.json
const configPath = path.join(process.cwd(), "firebase-applet-config.json");
let firebaseConfig: any = null;
if (fs.existsSync(configPath)) {
  try {
    firebaseConfig = JSON.parse(fs.readFileSync(configPath, "utf-8"));
  } catch (err) {
    console.error("Failed to parse firebase-applet-config.json:", err);
  }
}

// Fallback to environment variables (useful for cloud deployments like Vercel/Cloud Run)
if (!firebaseConfig && process.env.FIREBASE_API_KEY) {
  firebaseConfig = {
    projectId: process.env.FIREBASE_PROJECT_ID,
    firestoreDatabaseId: process.env.FIREBASE_DATABASE_ID || "(default)",
    apiKey: process.env.FIREBASE_API_KEY
  };
}

if (!isValidFirestoreConfig(firebaseConfig)) {
  if (firebaseConfig) {
    console.warn("Invalid Firestore configuration detected; skipping Firestore connection and using local file fallback.");
  } else {
    console.log("No Firestore configuration found; using local file data fallback.");
  }
  firebaseConfig = null;
}

// REST serialization/deserialization helpers
function toFirestoreValue(val: any): any {
  if (val === null || val === undefined) {
    return { nullValue: null };
  }
  if (typeof val === "string") {
    return { stringValue: val };
  }
  if (typeof val === "number") {
    return Number.isInteger(val) ? { integerValue: val.toString() } : { doubleValue: val };
  }
  if (typeof val === "boolean") {
    return { booleanValue: val };
  }
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map(toFirestoreValue) } };
  }
  if (typeof val === "object") {
    const fields: any = {};
    for (const k of Object.keys(val)) {
      fields[k] = toFirestoreValue(val[k]);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function fromFirestoreValue(fVal: any): any {
  if (!fVal) return null;
  if ("nullValue" in fVal) return null;
  if ("stringValue" in fVal) return fVal.stringValue;
  if ("integerValue" in fVal) return parseInt(fVal.integerValue, 10);
  if ("doubleValue" in fVal) return parseFloat(fVal.doubleValue);
  if ("booleanValue" in fVal) return fVal.booleanValue;
  if ("arrayValue" in fVal) {
    const values = fVal.arrayValue.values || [];
    return values.map(fromFirestoreValue);
  }
  if ("mapValue" in fVal) {
    const fields = fVal.mapValue.fields || {};
    const obj: any = {};
    for (const k of Object.keys(fields)) {
      obj[k] = fromFirestoreValue(fields[k]);
    }
    return obj;
  }
  return null;
}

export function toFirestoreFields(obj: any): any {
  const fields: any = {};
  for (const k of Object.keys(obj)) {
    fields[k] = toFirestoreValue(obj[k]);
  }
  return { fields };
}

export function fromFirestoreFields(doc: any): any {
  if (!doc) return null;
  if (doc.fields) {
    const obj: any = {};
    for (const k of Object.keys(doc.fields)) {
      obj[k] = fromFirestoreValue(doc.fields[k]);
    }
    if (doc.name) {
      const nameParts = doc.name.split("/");
      const docId = decodeURIComponent(nameParts[nameParts.length - 1]);
      obj.id = docId;
    }
    return obj;
  }
  return null;
}

export async function firestoreGetDoc(collection: string, docId: string): Promise<any | null> {
  if (!firebaseConfig) return null;
  const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents/${collection}/${encodeURIComponent(docId)}?key=${firebaseConfig.apiKey}`;
  try {
    const res = await fetch(url);
    if (res.status === 404) return null;
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`HTTP ${res.status}: ${errText}`);
    }
    const data = await res.json();
    return fromFirestoreFields(data);
  } catch (error: any) {
    console.error(`REST Firestore getDoc failed for ${collection}/${docId}:`, error.message || error);
    throw error;
  }
}

export async function firestoreSetDoc(collection: string, docId: string, data: any): Promise<void> {
  if (!firebaseConfig) return;
  const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents/${collection}/${encodeURIComponent(docId)}?key=${firebaseConfig.apiKey}`;
  const payload = toFirestoreFields(data);
  try {
    const res = await fetch(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`HTTP ${res.status}: ${errText}`);
    }
  } catch (error: any) {
    console.error(`REST Firestore setDoc failed for ${collection}/${docId}:`, error.message || error);
    throw error;
  }
}

export async function firestoreDeleteDoc(collection: string, docId: string): Promise<void> {
  if (!firebaseConfig) return;
  const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents/${collection}/${encodeURIComponent(docId)}?key=${firebaseConfig.apiKey}`;
  try {
    const res = await fetch(url, {
      method: "DELETE"
    });
    if (!res.ok && res.status !== 404) {
      const errText = await res.text();
      throw new Error(`HTTP ${res.status}: ${errText}`);
    }
  } catch (error: any) {
    console.error(`REST Firestore deleteDoc failed for ${collection}/${docId}:`, error.message || error);
    throw error;
  }
}

export async function firestoreListDocs(collection: string): Promise<any[]> {
  if (!firebaseConfig) return [];
  const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents:runQuery?key=${firebaseConfig.apiKey}`;
  const payload = {
    structuredQuery: {
      from: [
        {
          collectionId: collection,
          allDescendants: false
        }
      ]
    }
  };
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (res.status === 404) return [];
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`HTTP ${res.status}: ${errText}`);
    }
    const data = await res.json();
    const list: any[] = [];
    if (Array.isArray(data)) {
      for (const item of data) {
        if (item.document) {
          const doc = fromFirestoreFields(item.document);
          if (doc) list.push(doc);
        }
      }
    }
    return list;
  } catch (error: any) {
    console.error(`REST Firestore listDocs failed for ${collection}:`, error.message || error);
    throw error;
  }
}

export async function initFirestore() {
  try {
    const products = await firestoreListDocs("products");

    if (products.length === 0) {
      console.log("Firestore is empty. Seeding INITIAL_DATABASE to Firestore...");
      for (const p of INITIAL_DATABASE.products) {
        await firestoreSetDoc("products", p.id, p);
      }
      for (const c of INITIAL_DATABASE.clients) {
        await firestoreSetDoc("clients", c.id, c);
      }
      for (const s of INITIAL_DATABASE.suppliers) {
        await firestoreSetDoc("suppliers", s.id, s);
      }
      for (const q of INITIAL_DATABASE.quotes) {
        await firestoreSetDoc("quotes", q.id, q);
      }
      for (const log of INITIAL_DATABASE.stockLogs) {
        await firestoreSetDoc("stockLogs", log.id, log);
      }
      console.log("Seeding complete!");
      dbCache = JSON.parse(JSON.stringify(INITIAL_DATABASE));
    } else {
      console.log("Firestore contains data. Loading cache from Firestore...");
      const clients = await firestoreListDocs("clients");
      const suppliers = await firestoreListDocs("suppliers");
      const quotes = await firestoreListDocs("quotes");
      const stockLogs = await firestoreListDocs("stockLogs");

      stockLogs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

      dbCache = { products, clients, suppliers, quotes, stockLogs };
      console.log(`Firestore data loaded successfully: ${products.length} products, ${quotes.length} quotes.`);
    }
    isFirestoreConnected = true;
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

export function getDB(): ERPDatabase {
  return dbCache;
}

export function saveDB(db: ERPDatabase) {
  dbCache = db;
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
  } catch (error) {
    console.error("Error writing local backup data file", error);
  }
}

const SHARED_DB_KEY = "company_shared_ledger";
const userCaches: Record<string, ERPDatabase> = {};

function getUserFilePath(email: string): string {
  // Use a single shared local database file to match the shared ledger behavior
  return path.join(process.cwd(), "data_shared.json");
}

function loadUserDBLocal(email: string): ERPDatabase {
  const filePath = getUserFilePath(email);
  if (fs.existsSync(filePath)) {
    try {
      return JSON.parse(fs.readFileSync(filePath, "utf-8"));
    } catch (err) {
      console.error("Failed to read local shared database:", err);
    }
  }
  return {
    products: [],
    clients: [],
    suppliers: [],
    quotes: [],
    stockLogs: []
  };
}

function saveUserDBLocal(email: string, db: ERPDatabase) {
  const filePath = getUserFilePath(email);
  try {
    fs.writeFileSync(filePath, JSON.stringify(db, null, 2), "utf-8");
  } catch (err) {
    console.error("Failed to write local shared database:", err);
  }
}

export async function getUserDB(email: string): Promise<ERPDatabase> {
  const dbId = SHARED_DB_KEY;
  
  if (userCaches[dbId]) {
    return userCaches[dbId];
  }

  try {
    const data = await firestoreGetDoc("user_databases", dbId);
    if (data) {
      const db: ERPDatabase = {
        products: data.products || [],
        clients: data.clients || [],
        suppliers: data.suppliers || [],
        quotes: data.quotes || [],
        stockLogs: data.stockLogs || []
      };
      userCaches[dbId] = db;
      saveUserDBLocal(dbId, db);
      return db;
    }
  } catch (err) {
    console.warn(`Failed to fetch shared database from Firestore for ${dbId}, using local cache fallback:`, err);
  }

  const local = loadUserDBLocal(dbId);
  userCaches[dbId] = local;
  return local;
}

export async function saveUserDB(email: string, db: ERPDatabase): Promise<void> {
  const dbId = SHARED_DB_KEY;
  userCaches[dbId] = db;
  saveUserDBLocal(dbId, db);

  try {
    await firestoreSetDoc("user_databases", dbId, db);
  } catch (err) {
    console.error(`Failed to sync shared database to Firestore for ${dbId}:`, err);
  }
}

export function syncDocToFirestore(collectionName: string, docId: string, data: any) {
  firestoreSetDoc(collectionName, docId, data)
    .catch(err => {
      console.error(`Async Firestore sync failure on collection ${collectionName}, doc ${docId}:`, err);
    });
}

export function syncDocDeleteFromFirestore(collectionName: string, docId: string) {
  firestoreDeleteDoc(collectionName, docId)
    .catch(err => {
      console.error(`Async Firestore delete failure on collection ${collectionName}, doc ${docId}:`, err);
    });
}

let geminiClient: GoogleGenAI | null = null;

export function getGemini(): GoogleGenAI {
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
