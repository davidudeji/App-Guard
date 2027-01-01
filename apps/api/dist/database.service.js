"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.DatabaseService = void 0;
exports.ensureDevelopmentAdmin = ensureDevelopmentAdmin;
const common_1 = require("@nestjs/common");
const database_1 = require("@appguard/database");
let DatabaseService = class DatabaseService extends database_1.PrismaClient {
    async onModuleInit() {
        await this.$connect();
        await ensureDevelopmentAdmin(this);
    }
    async onModuleDestroy() {
        await this.$disconnect();
    }
};
exports.DatabaseService = DatabaseService;
exports.DatabaseService = DatabaseService = __decorate([
    (0, common_1.Injectable)()
], DatabaseService);
async function ensureDevelopmentAdmin(database) {
    if (process.env.NODE_ENV === "production" || process.env.ENABLE_DEV_ADMIN !== "true")
        return;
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
    const bcryptModule = await Promise.resolve().then(() => __importStar(require("bcryptjs")));
    const bcrypt = (bcryptModule.default ?? bcryptModule);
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
