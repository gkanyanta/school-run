import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

const SECRET = new TextEncoder().encode(
  process.env.NEXTAUTH_SECRET || "school-run-secret"
);

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function createToken(payload: { userId: string; role: string; email: string }) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(SECRET);
}

export async function verifyToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return payload as { userId: string; role: string; email: string };
  } catch {
    return null;
  }
}

export async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth-token")?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function requireAuth() {
  const session = await getSession();
  if (!session) {
    return { session: null, response: NextResponse.redirect(new URL("/login", process.env.NEXTAUTH_URL)) };
  }
  return { session, response: null };
}

export async function requireRole(allowedRoles: string[]) {
  const session = await getSession();
  if (!session || !allowedRoles.includes(session.role)) {
    return { session: null, response: NextResponse.json({ error: "Unauthorized" }, { status: 403 }) };
  }
  return { session, response: null };
}

export async function seedAdminUser() {
  const existing = await prisma.user.findFirst({ where: { role: "ADMIN" } });
  if (!existing) {
    await prisma.user.create({
      data: {
        name: "Admin",
        email: "admin@schoolrun.com",
        password: await hashPassword("admin123"),
        role: "ADMIN",
      },
    });
  }
}
