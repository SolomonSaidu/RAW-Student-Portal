import "dotenv/config";
import bcrypt from "bcryptjs";
import { env } from "../src/config/env";
import prisma from "../src/lib/prisma";

async function main() {
  if (!env.ADMIN_NAME || !env.ADMIN_PASSWORD) {
    // eslint-disable-next-line no-console
    console.log("ADMIN_NAME and ADMIN_PASSWORD are not set; skipping admin seed");
    return;
  }

  const passwordHash = await bcrypt.hash(env.ADMIN_PASSWORD, 12);

  const admin = await prisma.admin.upsert({
    where: { name: env.ADMIN_NAME },
    update: {},
    create: { name: env.ADMIN_NAME, passwordHash },
  });

  // eslint-disable-next-line no-console
  console.log(`Admin ready: ${admin.name}`);
}

main()
  .catch((error) => {
    // eslint-disable-next-line no-console
    console.error("Seed failed", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
