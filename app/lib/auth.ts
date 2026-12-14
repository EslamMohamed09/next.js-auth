import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { db } from "./db";
import { Role, type User } from "../types";

const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }
  return secret;
};

export const hashPassword = async (password: string): Promise<string> => {
  return bcrypt.hash(password, 12);
};

export const verifyPassword = async (password: string, hashedPassword: string): Promise<boolean> => {
  return bcrypt.compare(password, hashedPassword);
};

export const generateToken = (userId: string): string => {
  return jwt.sign({ userId }, getJwtSecret(), { expiresIn: "7d" });
};

export const verifyToken = (token: string): { userId: string } => {
  const payload = jwt.verify(token, getJwtSecret());
  if (typeof payload === "string" || typeof payload.userId !== "string") {
    throw new Error("Invalid authentication token");
  }
  return { userId: payload.userId };
};

export const getCurrentUser = async (): Promise<User | null> => {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    if(!token) return null;
    const decode = verifyToken(token);

    const userFromDb = await db.orm.public.User.first({ id: decode.userId });

    if(!userFromDb) return null;
    const { password, ...user } = userFromDb;
    return user as User;
  } catch (error) {
    console.error("Error:", error);
    return null;
  }
};

export const checkUserPermission = (user: User, requiredRole: Role): boolean => {
  const roleHierarchy = {
    [Role.GUEST]:0,
    [Role.USER]:1,
    [Role.MANAGER]:2,
    [Role.ADMIN]:3,
  };
  return roleHierarchy[user.role] >= roleHierarchy[requiredRole];
};
