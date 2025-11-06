/* eslint-disable @typescript-eslint/no-explicit-any */
// server/src/routes/auth.ts
import bcrypt from "bcrypt";
import prisma from "../prisma";
import { generateToken, verifyToken } from "../utils/jwt";

const SALT_ROUNDS = 10;

export async function registerHandler(req: any, res: any) {
  const { email, password, name, role = "user" } = req.body;
  if (!email || !password) return res.status(400).json({ message: "Email & password required" });

  const existing = await prisma.user.findUnique({ where: { email }});
  if (existing) return res.status(409).json({ message: "Email already" });

  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await prisma.user.create({
    data: {
      email, password: hash, name,
      roles: { create: { role: { connect: { name: role } } } }
    },
    include: { roles: { include: { role: true } } }
  });

  const roles = user.roles.map((r: any) => r.role.name);
  const token = generateToken({ userId: user.id, email: user.email, roles });

  res.setHeader("Set-Cookie", `token=${token}; HttpOnly; Path=/; Max-Age=${7*24*3600}`);
  return res.status(201).json({ id: user.id, email: user.email, roles });
}

export async function loginHandler(req: any, res: any) {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({ where: { email }, include: { roles: { include: { role: true } } }});
  if (!user) return res.status(401).json({ message: "Invalid" });

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return res.status(401).json({ message: "Invalid" });

  const roles = user.roles.map((r: any) => r.role.name);
  const token = generateToken({ userId: user.id, email: user.email, roles });

  res.setHeader("Set-Cookie", `token=${token}; HttpOnly; Path=/; Max-Age=${7*24*3600}`);
  return res.json({ id: user.id, email: user.email, roles });
}

export async function meHandler(req: any, res: any) {
  const token = req.cookies?.token;
  if (!token) return res.json(null);
  try {
    const payload = verifyToken(token) as { userId: string } | null;
    if (!payload) return res.status(401).json(null);

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { roles: { include: { role: true } } }
    });
    if (!user) return res.json(null);
    return res.json({
      id: user.id,
      email: user.email,
      name: user.name,
      roles: user.roles.map((r: any) => r.role.name),
    });
  } catch {
    return res.status(401).json(null);
  }
}

export async function logoutHandler(req: any, res: any) {
  res.setHeader("Set-Cookie", `token=; HttpOnly; Path=/; Max-Age=0`);
  return res.json({ ok: true });
}
