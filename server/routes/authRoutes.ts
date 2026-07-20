import { Router, Request, Response } from "express";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { firestoreGetDoc, firestoreSetDoc, firestoreDeleteDoc, firestoreListDocs } from "../services/databaseService.js";

const router = Router();

const USERS_FILE = path.join(process.cwd(), "users_db.json");

interface UserRecord {
  email: string;
  fullName: string;
  role: string;
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
}

export interface SessionRecord {
  email: string;
  fullName: string;
  role: string;
  expiresAt: number;
}

interface LocalDB {
  users: Record<string, UserRecord>;
  sessions: Record<string, SessionRecord>;
}

function loadLocalDB(): LocalDB {
  if (fs.existsSync(USERS_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(USERS_FILE, "utf-8"));
    } catch (e) {
      console.error("Failed to parse users_db.json:", e);
    }
  }
  return { users: {}, sessions: {} };
}

function saveLocalDB(db: LocalDB) {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(db, null, 2), "utf-8");
  } catch (e) {
    console.error("Failed to write users_db.json:", e);
  }
}

// Helper functions for crypto
function generateSalt(): string {
  return crypto.randomBytes(16).toString("hex");
}

function hashPassword(password: string, salt: string): string {
  return crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
}

function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

interface SessionData {
  token: string;
  email: string;
  fullName: string;
  role: string;
  expiresAt: number;
}

// Abstraction helpers that attempt Firestore first, and fall back to local users_db.json on failure
async function dbGetUser(email: string): Promise<UserRecord | null> {
  try {
    const data = await firestoreGetDoc("users", email);
    if (data) return data as UserRecord;
    return null;
  } catch (error: any) {
    console.warn("Firestore getUser failed, falling back to local storage:", error.message || error);
    const local = loadLocalDB();
    return local.users[email] || null;
  }
}

async function dbSetUser(email: string, user: UserRecord): Promise<void> {
  try {
    await firestoreSetDoc("users", email, user);
  } catch (error: any) {
    console.warn("Firestore setUser failed, falling back to local storage:", error.message || error);
  }
  // Always update local storage too as backup/fallback
  const local = loadLocalDB();
  local.users[email] = user;
  saveLocalDB(local);
}

async function dbDeleteUser(email: string): Promise<void> {
  try {
    await firestoreDeleteDoc("users", email);
  } catch (error: any) {
    console.warn("Firestore deleteUser failed, falling back to local storage:", error.message || error);
  }
  const local = loadLocalDB();
  delete local.users[email];
  saveLocalDB(local);
}

export async function dbGetSession(token: string): Promise<SessionRecord | null> {
  try {
    const data = await firestoreGetDoc("sessions", token);
    if (data) return data as SessionRecord;
    return null;
  } catch (error: any) {
    console.warn("Firestore getSession failed, falling back to local storage:", error.message || error);
    const local = loadLocalDB();
    return local.sessions[token] || null;
  }
}

async function dbSetSession(token: string, session: SessionRecord): Promise<void> {
  try {
    await firestoreSetDoc("sessions", token, session);
  } catch (error: any) {
    console.warn("Firestore setSession failed, falling back to local storage:", error.message || error);
  }
  // Always update local storage too
  const local = loadLocalDB();
  local.sessions[token] = session;
  saveLocalDB(local);
}

export async function dbDeleteSession(token: string): Promise<void> {
  try {
    await firestoreDeleteDoc("sessions", token);
  } catch (error: any) {
    console.warn("Firestore deleteSession failed, falling back to local storage:", error.message || error);
  }
  const local = loadLocalDB();
  delete local.sessions[token];
  saveLocalDB(local);
}

async function dbDeleteSessionsForEmail(email: string): Promise<void> {
  try {
    const sessions = await firestoreListDocs("sessions");
    for (const s of sessions) {
      if (s.email === email && s.id) {
        await firestoreDeleteDoc("sessions", s.id);
      }
    }
  } catch (error: any) {
    console.warn("Firestore deleteSessionsForEmail failed, falling back to local storage:", error.message || error);
  }
  const local = loadLocalDB();
  for (const token of Object.keys(local.sessions)) {
    if (local.sessions[token].email === email) {
      delete local.sessions[token];
    }
  }
  saveLocalDB(local);
}

// Token helper to get session from headers or body
async function getSessionFromRequest(req: Request): Promise<SessionData | null> {
  let token = "";
  if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
    token = req.headers.authorization.split(" ")[1];
  } else if (req.body.token) {
    token = req.body.token;
  }

  if (!token) return null;

  try {
    const data = await dbGetSession(token);
    if (!data) return null;

    if (data.expiresAt < Date.now()) {
      // Clean up expired session asynchronously
      dbDeleteSession(token).catch(() => {});
      return null;
    }
    return { token, ...data } as SessionData;
  } catch (error) {
    console.error("Error fetching session:", error);
    return null;
  }
}

// 1. SIGNUP ENDPOINT
router.post("/signup", async (req: Request, res: Response) => {
  const { email, password, fullName, role } = req.body;

  if (!email || !password || !fullName || !role) {
    res.status(400).json({ error: "Missing required fields: email, password, fullName, and role are required." });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  
  // Validate role selection
  const allowedRoles = ["System Administrator", "Inventory Officer", "Sales Manager"];
  if (!allowedRoles.includes(role)) {
    res.status(400).json({ error: `Invalid role selected. Allowed roles are: ${allowedRoles.join(", ")}` });
    return;
  }

  try {
    const existingUser = await dbGetUser(normalizedEmail);

    if (existingUser) {
      res.status(400).json({ error: "An account with this email address is already registered." });
      return;
    }

    const salt = generateSalt();
    const passwordHash = hashPassword(password, salt);

    const newUser: UserRecord = {
      email: normalizedEmail,
      fullName: fullName.trim(),
      role,
      passwordHash,
      passwordSalt: salt,
      createdAt: new Date().toISOString()
    };

    await dbSetUser(normalizedEmail, newUser);

    // Auto-create a session
    const token = generateSessionToken();
    const expiresAt = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

    const newSession: SessionRecord = {
      email: normalizedEmail,
      fullName: newUser.fullName,
      role: newUser.role,
      expiresAt
    };

    await dbSetSession(token, newSession);

    res.status(201).json({
      token,
      user: {
        email: normalizedEmail,
        fullName: newUser.fullName,
        role: newUser.role
      }
    });
  } catch (error) {
    console.error("Signup error:", error);
    res.status(500).json({ error: "Internal server error during account registration." });
  }
});

// 2. LOGIN ENDPOINT
router.post("/login", async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required." });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();

  try {
    const userData = await dbGetUser(normalizedEmail);

    if (!userData) {
      res.status(401).json({ error: "Invalid email or passcode. Please check your credentials and try again." });
      return;
    }

    const computedHash = hashPassword(password, userData.passwordSalt);
    if (computedHash !== userData.passwordHash) {
      res.status(401).json({ error: "Invalid email or passcode. Please check your credentials and try again." });
      return;
    }

    // Generate a session token
    const token = generateSessionToken();
    const expiresAt = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

    const newSession: SessionRecord = {
      email: normalizedEmail,
      fullName: userData.fullName,
      role: userData.role,
      expiresAt
    };

    await dbSetSession(token, newSession);

    res.json({
      token,
      user: {
        email: normalizedEmail,
        fullName: userData.fullName,
        role: userData.role
      }
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Internal server error during authentication." });
  }
});

// 3. LOGOUT ENDPOINT
router.post("/logout", async (req: Request, res: Response) => {
  let token = "";
  if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
    token = req.headers.authorization.split(" ")[1];
  } else if (req.body.token) {
    token = req.body.token;
  }

  if (!token) {
    res.status(400).json({ error: "Active token required for logout." });
    return;
  }

  try {
    await dbDeleteSession(token);
    res.json({ success: true, message: "Logged out successfully." });
  } catch (error) {
    console.error("Logout error:", error);
    res.status(500).json({ error: "Internal server error during logout." });
  }
});

// 4. VERIFY / SESSION CHECK
router.post("/verify", async (req: Request, res: Response) => {
  const session = await getSessionFromRequest(req);
  if (!session) {
    res.status(401).json({ error: "Session is invalid or has expired." });
    return;
  }

  try {
    const userData = await dbGetUser(session.email);

    if (!userData) {
      res.status(404).json({ error: "User account no longer exists." });
      return;
    }

    res.json({
      token: session.token,
      user: {
        email: session.email,
        fullName: userData.fullName || session.fullName,
        role: userData.role || session.role
      }
    });
  } catch (error) {
    console.error("Verification error:", error);
    res.status(500).json({ error: "Internal server error during verification." });
  }
});

// 5. REMOVE PROFILE (Erase all data)
router.post("/delete-profile", async (req: Request, res: Response) => {
  const session = await getSessionFromRequest(req);
  if (!session) {
    res.status(401).json({ error: "Authentication required to delete profile." });
    return;
  }

  const emailToDelete = session.email;

  try {
    await dbDeleteUser(emailToDelete);
    await dbDeleteSessionsForEmail(emailToDelete);

    res.json({
      success: true,
      message: "Your profile, account records, and active sessions have been permanently deleted from the ERP database."
    });
  } catch (error) {
    console.error("Profile deletion error:", error);
    res.status(500).json({ error: "Failed to erase profile and user data." });
  }
});

export default router;
