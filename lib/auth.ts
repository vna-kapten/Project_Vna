import jwt from "jsonwebtoken";

export function signSession(payload: object) {
  return jwt.sign(payload, process.env.NEXTAUTH_SECRET || "development-secret", { expiresIn: "2h" });
}

export function verifySession(token: string) {
  try {
    return jwt.verify(token, process.env.NEXTAUTH_SECRET || "development-secret");
  } catch {
    return null;
  }
}
