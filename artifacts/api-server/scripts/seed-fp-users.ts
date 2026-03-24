import bcrypt from "bcrypt";
import { db, fpUsersTable } from "@workspace/db";

const users = [
  { email: "cidde1984@gmail.com", password: "Battpro2025!", role: "admin" },
  { email: "wouters.tinne23@gmail.com", password: "Battpro2025!", role: "admin" },
  { email: "battprocv@gmail.com", password: "Battpro2025!", role: "planning_only" },
];

for (const u of users) {
  const hash = await bcrypt.hash(u.password, 12);
  await db
    .insert(fpUsersTable)
    .values({ email: u.email, passwordHash: hash, role: u.role })
    .onConflictDoUpdate({
      target: fpUsersTable.email,
      set: { passwordHash: hash, role: u.role },
    });
  console.log("Seeded:", u.email, "(" + u.role + ")");
}

console.log("Done!");
process.exit(0);
