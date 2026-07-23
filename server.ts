import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { initFirestore } from "./server/services/databaseService.js";

// Import modular API routes
import dashboardRoutes from "./server/routes/dashboardRoutes.js";
import productRoutes from "./server/routes/productRoutes.js";
import clientRoutes from "./server/routes/clientRoutes.js";
import supplierRoutes from "./server/routes/supplierRoutes.js";
import stockLogRoutes from "./server/routes/stockLogRoutes.js";
import quoteRoutes from "./server/routes/quoteRoutes.js";
import geminiRoutes from "./server/routes/geminiRoutes.js";
import authRoutes from "./server/routes/authRoutes.js";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Register API Routes
app.use("/api/auth", authRoutes);
app.use("/api", dashboardRoutes);
app.use("/api/products", productRoutes);
app.use("/api/clients", clientRoutes);
app.use("/api/suppliers", supplierRoutes);
app.use("/api/stock-logs", stockLogRoutes);
app.use("/api/quotes", quoteRoutes);
app.use("/api/gemini", geminiRoutes);

// Setup Vite dev server middleware in dev mode or static files serving in production
async function startServer() {
  // Initialize database (Firestore / local fallback)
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
