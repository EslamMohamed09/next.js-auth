import { generateToken, hashPassword } from "@/app/lib/auth";
import { db } from "@/app/lib/db";
import { Role } from "@/app/types";
import { NextResponse, type NextRequest } from "next/server";

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {

    const body: unknown = await request.json();

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Name, email and password are required" },
        { status: 400 },
      );
    }

    const { name, email, password, teamCode } = body as Record<string, unknown>;

    if (typeof name !== "string" || !name.trim() ||
        typeof email !== "string" || !email.trim() ||
        typeof password !== "string" || !password
    ) {
      return NextResponse.json(
        { error: "Name, email, and password are required" },
        { status: 400 },
      );
    }

    const existingUser = await db.orm.public.User.where({ email: email.trim() }).first();
    if (existingUser) {
      return NextResponse.json(
        { error: "User with this email address exists" },
        { status: 409 },
      );
    }

    let team: Awaited<ReturnType<typeof db.orm.public.Team.first>> = null;
    if (teamCode !== undefined && teamCode !== null && teamCode !== "") {
      if (typeof teamCode !== "string") {
        return NextResponse.json(
          { error: "Please enter a valid team code" },
          { status: 400 },
        );
      }

      team = await db.orm.public.Team.where({ code: teamCode }).first();
      if (!team) {
        return NextResponse.json(
          { error: "Please enter a valid team code" },
          { status: 400 },
        );
      }
    }

    const hashedPassword = await hashPassword(password);
    const { userCount } = await db.orm.public.User.aggregate((aggregate) => ({
      userCount: aggregate.count(),
    }));
    const role = userCount === 0 ? Role.ADMIN : Role.USER;

    const user = await db.orm.public.User.create({
      name: name.trim(),
      email: email.trim(),
      password: hashedPassword,
      role,
      teamId: team?.id ?? null,
    });

    const token = generateToken(user.id);

    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        teamId: user.teamId,
        team,
        token,
      },
    });

    response.cookies.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error("Registration failed:", error);
    return NextResponse.json(
      { error: "Internal server error. Something went wrong." },
      { status: 500 },
    );
  }
}
