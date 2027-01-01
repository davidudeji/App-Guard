import { Injectable, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { PrismaClient } from "@appguard/database";

@Injectable()
export class DatabaseService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit(): Promise<void> {
    await this.$connect();
    await ensureDevelopmentAdmin(this);
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}

export async function ensureDevelopmentAdmin(database: PrismaClient): Promise<void> {
  if (process.env.NODE_ENV === "production" || process.env.ENABLE_DEV_ADMIN !== "true") return;

  const email = (process.env.DEV_ADMIN_EMAIL ?? "admin@appguard.local").trim().toLowerCase();
  const name = (process.env.DEV_ADMIN_NAME ?? "Local Administrator").trim();
  const password = process.env.DEV_ADMIN_PASSWORD ?? "Dev-Admin-2027!";
  const slug = (process.env.DEV_ADMIN_WORKSPACE_SLUG ?? "local-admin").trim().toLowerCase();

  if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(slug)) {
    throw new Error("DEV_ADMIN_WORKSPACE_SLUG must be a valid lowercase workspace slug.");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("DEV_ADMIN_EMAIL must be a valid email address.");
  }
  if (password.length < 12 || password.length > 128) {
    throw new Error("DEV_ADMIN_PASSWORD must contain between 12 and 128 characters.");
  }
  if (!name || name.length > 120) {
    throw new Error("DEV_ADMIN_NAME must contain between 1 and 120 characters.");
  }

  const bcryptModule = await import("bcryptjs");
  const bcrypt = (bcryptModule.default ?? bcryptModule) as typeof bcryptModule;
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await database.user.upsert({
    where: { email },
    create: { email, name, passwordHash, status: "ACTIVE" },
    update: { name, passwordHash, status: "ACTIVE" },
  });

  const workspace = await database.workspace.upsert({
    where: { slug },
    create: {
      name: process.env.DEV_ADMIN_WORKSPACE_NAME?.trim() || "Local Admin Workspace",
      slug,
      ownerId: user.id,
    },
    update: { ownerId: user.id, status: "ACTIVE" },
  });

  await database.workspaceMember.upsert({
    where: { workspaceId_userId: { workspaceId: workspace.id, userId: user.id } },
    create: { workspaceId: workspace.id, userId: user.id, role: "OWNER" },
    update: { role: "OWNER" },
  });
}
