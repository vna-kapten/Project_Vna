import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const users = [
    { name: "Administrator", email: "admin@smartlens.local", role: "admin" },
    { name: "Budi Santoso", email: "budi@smartlens.local", role: "fotografer" },
    { name: "Siti Rahma", email: "siti@smartlens.local", role: "fotografer" },
    { name: "Andi Pratama", email: "andi@smartlens.local", role: "fotografer" }
  ];

  for (const user of users) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: {},
      create: { ...user, passwordHash: await bcrypt.hash("SmartLens123!", 12) }
    });
  }

  await prisma.preset.createMany({
    skipDuplicates: true,
    data: [
      { name: "Natural", type: "fair", values: { warmth: 0, balance: 0 } },
      { name: "Seimbang", type: "fair", values: { warmth: 0, balance: 3 } },
      { name: "Hangat", type: "fair", values: { warmth: 8, balance: 0 } },
      { name: "Sejuk", type: "fair", values: { warmth: -8, balance: 0 } }
    ]
  });
}

main().finally(() => prisma.$disconnect());
