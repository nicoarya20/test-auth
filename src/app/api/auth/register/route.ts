import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import prisma from "@/lib/prisma";
import { generateToken } from "../../../../../server/src/utils/jwt";

const SALT_ROUNDS = 10;

export async function POST(req: Request) {
  const { email, password, name, role = "user" } = await req.json();

  if (!email || !password) {
    return NextResponse.json({ message: "Email & password required" }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return NextResponse.json({ message: "Email already exists" }, { status: 409 });

  const hash = await bcrypt.hash(password, SALT_ROUNDS);

  // pastikan role-nya ada
  let roleData = await prisma.role.findUnique({ where: { name: role } });
  if (!roleData) {
    roleData = await prisma.role.create({ data: { name: role } });
  }

  const user = await prisma.user.create({
    data: {
      email,
      password: hash,
      name,
      roles: { create: { roleId: roleData.id } },
    },
    include: { roles: { include: { role: true } } },
  });

  const roles = user.roles.map((r) => r.role.name);
  const token = generateToken({ userId: user.id, email: user.email, roles });

  const res = NextResponse.json({ id: user.id, email: user.email, roles });
  res.cookies.set("token", token, { httpOnly: true, path: "/", maxAge: 7 * 24 * 3600 });

  return res;
}
