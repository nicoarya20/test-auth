import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import prisma from "@/lib/prisma";
import { generateToken } from "../../../../../server/src/utils/jwt";


export async function POST(req: Request) {
  const { email, password } = await req.json();

  const user = await prisma.user.findUnique({
    where: { email },
    include: { roles: { include: { role: true } } },
  });

  if (!user) return NextResponse.json({ message: "Invalid credentials" }, { status: 401 });

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) return NextResponse.json({ message: "Invalid credentials" }, { status: 401 });

  const roles = user.roles.map((r) => r.role.name);
  const token = generateToken({ userId: user.id, email: user.email, roles });

  const res = NextResponse.json({ id: user.id, email: user.email, roles });
  res.cookies.set("token", token, { httpOnly: true, path: "/", maxAge: 7 * 24 * 3600 });

  return res;
}
