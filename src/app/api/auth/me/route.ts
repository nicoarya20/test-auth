import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken } from "../../../../../server/src/utils/jwt";

export async function GET(req: Request) {
  const cookie = req.headers.get("cookie") || "";
  const token = cookie.split("token=")[1]?.split(";")[0];

  if (!token) {
    return NextResponse.json({ message: "Not logged in" }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload || typeof payload === "string") {
    return NextResponse.json({ message: "Invalid token" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    include: { roles: { include: { role: true } } },
  });

  if (!user) {
    return NextResponse.json({ message: "User not found" }, { status: 404 });
  }

  return NextResponse.json({
    id: user.id,
    email: user.email,
    name: user.name,
    roles: user.roles.map((r) => r.role.name),
  });
}
