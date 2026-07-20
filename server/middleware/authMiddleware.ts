import { Request, Response, NextFunction } from "express";
import { dbGetSession } from "../routes/authRoutes.js";

export interface AuthenticatedRequest extends Request {
  userEmail?: string;
  userFullName?: string;
  userRole?: string;
}

export async function authenticateUser(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  let token = "";
  if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
    token = req.headers.authorization.split(" ")[1];
  } else if (req.body.token) {
    token = req.body.token;
  } else if (req.query.token) {
    token = req.query.token as string;
  }

  if (!token) {
    res.status(401).json({ error: "Authentication required to access this ERP ledger resource." });
    return;
  }

  try {
    const session = await dbGetSession(token);
    if (!session || session.expiresAt < Date.now()) {
      res.status(401).json({ error: "Active session has expired or is invalid." });
      return;
    }

    req.userEmail = session.email;
    req.userFullName = session.fullName;
    req.userRole = session.role;
    next();
  } catch (error) {
    console.error("Authentication middleware error:", error);
    res.status(500).json({ error: "Internal server error during verification of your credentials." });
  }
}
