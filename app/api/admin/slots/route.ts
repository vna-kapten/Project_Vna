import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    users: [
      { name: "Budi", slots: 3, active: true },
      { name: "Siti", slots: 1, active: true }
    ],
    maxUsers: 5
  });
}
