import { NextRequest, NextResponse } from 'next/server';
import { db } from "@/app/lib/db";
import { getCurrentUser } from "@/app/lib/auth";

export async function Get(request: NextRequest) {
  try {
    const user = getCurrentUser();

    if(!user) {
      return NextResponse.json(
        {
          error: "You are not authorized to access user information",
        },
        { status: 401 }
      );
    }
    
    const searchParams = request.nextUrl.searchParams;
    const teamId = searchParams.get("teamId");
    const role = searchParams.get("role");

    // Build where clause based on user role
    const where: db.UserWhereInput = {};
    if(user.role === Role.ADMIN) {
       // Admin can see all users
    } else if(user.role === Role.MANAGER) {
      // Manager can see users in their team or cross team users but not cross team managers
      where.OR = [{teamId: user.teamId}, {role: Role.USER}];
    } else {
      // Regular users can only see in their team
      where.teamId = user.teamId;
      where.role = { not: Role.ADMIN };
    }

    // Additional filters
    if(teamId) {where.teamId = teamId;}
    if(role) {where.role = role;}

    const users = await db.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        name: true,
      }

    })

  } catch (error) {

  }
}