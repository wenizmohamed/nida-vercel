import crypto from "crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { SessionUser } from "./types";

const SESSION_COOKIE = "baldour_session";

function getJwtKey(): Uint8Array {
  const secret = process.env.JWT_SECRET || "baldour_dev_jwt_secret_change_in_prod_92f8a1c3d4e5";
  return new TextEncoder().encode(secret);
}

function getQrSecret(): string {
  return process.env.QR_HMAC_SECRET || "baldour_dev_qr_hmac_secret_change_in_prod_71b4e9a2";
}

export function getQrTtlSeconds(): number {
  const parsed = Number(process.env.QR_TOKEN_TTL_SECONDS || "28800"); // 8h Apple Live Activity cap
  return Number.isFinite(parsed) && parsed > 60 ? parsed : 28800;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  if (!stored.startsWith("scrypt:")) return false;
  const [, salt, keyHex] = stored.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export interface QrTokenPayload {
  oid: string; // opaque order UUID (zero customer PII)
  tid: string; // tenant UUID
  n: string;   // random nonce
  exp: number; // unix epoch seconds
}

/**
 * Generates an opaque, cryptographically signed HMAC-SHA256 QR token.
 * Contains ZERO customer PII (no phone, name, or sequential guessable ID).
 */
export function signOrderQrToken(payload: QrTokenPayload): string {
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getQrSecret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyOrderQrToken(
  token: string
): { valid: true; payload: QrTokenPayload } | { valid: false; reason: string } {
  if (!token || !token.includes(".")) {
    return { valid: false, reason: "malformed_token" };
  }
  const [body, sig] = token.split(".");
  if (!body || !sig) {
    return { valid: false, reason: "malformed_token" };
  }
  const expected = crypto.createHmac("sha256", getQrSecret()).update(body).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false, reason: "invalid_signature" };
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as QrTokenPayload;
    if (!parsed.oid || !parsed.tid || !parsed.exp) {
      return { valid: false, reason: "invalid_payload" };
    }
    if (Math.floor(Date.now() / 1000) > parsed.exp) {
      return { valid: false, reason: "expired_token" };
    }
    return { valid: true, payload: parsed };
  } catch {
    return { valid: false, reason: "decode_error" };
  }
}

export function verifyHmacWebhookSignature(rawBody: string, signatureHeader: string | null, secret: string): boolean {
  if (!secret || !signatureHeader) return false;
  const cleanSig = signatureHeader.replace(/^sha256=/i, "").trim();
  const computed = crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  const a = Buffer.from(cleanSig, "utf8");
  const b = Buffer.from(computed, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function createSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    userId: user.userId,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    tenantId: user.tenantId,
    branchId: user.branchId,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtKey());
}

export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtKey());
    return {
      userId: String(payload.userId),
      email: String(payload.email),
      fullName: String(payload.fullName),
      role: payload.role as SessionUser["role"],
      tenantId: payload.tenantId ? String(payload.tenantId) : null,
      branchId: payload.branchId ? String(payload.branchId) : null,
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function setSessionCookie(user: SessionUser): Promise<void> {
  const token = await createSessionToken(user);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

// Simple sliding-window in-memory rate limiter (upgradeable to Redis INCR/EXPIRE)
const rateBucket = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, maxRequests = 120, windowMs = 60_000): boolean {
  const now = Date.now();
  const cur = rateBucket.get(key);
  if (!cur || now > cur.resetAt) {
    rateBucket.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (cur.count >= maxRequests) return false;
  cur.count += 1;
  return true;
}
