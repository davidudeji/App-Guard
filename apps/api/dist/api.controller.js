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
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApiController = void 0;
const common_1 = require("@nestjs/common");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const node_crypto_1 = require("node:crypto");
const node_stream_1 = require("node:stream");
const promises_1 = require("node:stream/promises");
const yauzl = __importStar(require("yauzl"));
const database_service_1 = require("./database.service");
const dto_1 = require("./dto");
const http_1 = require("./http");
const security_1 = require("./security");
const mailer_1 = require("./mailer");
const MAX_APK_BYTES = boundedInteger(process.env.MAX_APK_BYTES, 100 * 1024 * 1024, 1024, 500 * 1024 * 1024);
const UPLOAD_TTL_MS = 15 * 60 * 1000;
const ACCESS_TTL_SECONDS = 15 * 60;
const RESET_TTL_MS = 30 * 60 * 1000;
const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const PROFILE_ENGINES = new Set(["MOBSF", "MANIFEST_ANALYSIS", "DEPENDENCY_ANALYSIS"]);
const severityValues = new Set(["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"]);
const evidenceGrades = new Set(["E0", "E1", "E2", "E3"]);
const loginBuckets = new Map();
const rateWindowMs = 15 * 60 * 1000;
const rateLimit = 10;
function boundedInteger(value, fallback, min, max) {
    if (!value)
        return fallback;
    const number = Number(value);
    if (!Number.isInteger(number) || number < min || number > max)
        return fallback;
    return number;
}
function fail(status, code, message) {
    throw new common_1.HttpException({ code, message }, status);
}
function bad(message) {
    return fail(400, "VALIDATION_ERROR", message);
}
function denied() {
    return fail(403, "PERMISSION_DENIED", "You do not have permission to perform this action.");
}
function missing() {
    return fail(404, "RESOURCE_NOT_FOUND", "The requested resource was not found.");
}
function conflict(message = "The requested operation conflicts with the current resource state.") {
    return fail(409, "CONFLICT", message);
}
function uuid(value, name = "id") {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) {
        bad(`${name} must be a valid UUID.`);
    }
    return value;
}
function pageParams(query) {
    const page = query.page === undefined ? 1 : Number(query.page);
    const pageSize = query.pageSize === undefined ? 20 : Number(query.pageSize);
    if (!Number.isInteger(page) || page < 1 || page > 1_000_000)
        bad("page must be a positive integer.");
    if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100)
        bad("pageSize must be between 1 and 100.");
    return { page, pageSize };
}
function pageResult(data, page, pageSize, totalItems) {
    return {
        __page: true,
        data,
        pagination: { page, pageSize, totalItems, totalPages: totalItems === 0 ? 0 : Math.ceil(totalItems / pageSize) },
    };
}
function cleanText(value, max) {
    const text = value.trim();
    if (!text || text.length > max || /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(text)) {
        bad("Text fields must be non-empty and contain only safe printable characters.");
    }
    return text;
}
function storageRoot() {
    return process.env.UPLOAD_DIR
        ? (0, node_path_1.join)(process.env.UPLOAD_DIR)
        : (0, node_path_1.join)(process.cwd(), ".appguard-storage");
}
function storagePath(key) {
    if (!/^[0-9a-f-]{36}\.(?:apk|pdf|csv|xlsx)$/i.test(key)) {
        fail(500, "INTERNAL_ERROR", "Stored artifact reference is invalid.");
    }
    return (0, node_path_1.join)(storageRoot(), key);
}
function checkRateLimit(key) {
    const now = Date.now();
    for (const [bucketKey, bucket] of loginBuckets) {
        if (bucket.expiresAt <= now)
            loginBuckets.delete(bucketKey);
    }
    if (loginBuckets.size > 10_000) {
        const firstKey = loginBuckets.keys().next().value;
        if (firstKey)
            loginBuckets.delete(firstKey);
    }
    const bucket = loginBuckets.get(key);
    if (bucket && bucket.count >= rateLimit && bucket.expiresAt > now) {
        throw new common_1.HttpException({ code: "RATE_LIMITED", message: "Too many attempts. Try again later." }, 429);
    }
    if (!bucket || bucket.expiresAt <= now) {
        loginBuckets.set(key, { count: 1, expiresAt: now + rateWindowMs });
    }
    else {
        bucket.count += 1;
    }
}
async function validateApkZip(path) {
    await new Promise((resolve, reject) => {
        yauzl.open(path, { lazyEntries: true, autoClose: true, validateEntrySizes: true, strictFileNames: true }, (openError, zip) => {
            if (openError || !zip)
                return reject(new Error("APK is not a valid ZIP archive."));
            let entries = 0;
            let expandedSize = 0;
            let hasManifest = false;
            zip.on("error", reject);
            zip.on("entry", (entry) => {
                entries += 1;
                expandedSize += entry.uncompressedSize;
                const entryName = entry.fileName;
                const parts = entryName.replace(/\\/g, "/").split("/");
                const mode = (entry.externalFileAttributes >>> 16) & 0o170000;
                if (entries > 100_000 ||
                    expandedSize > 1_000_000_000 ||
                    entryName.startsWith("/") ||
                    entryName.includes("\\") ||
                    parts.includes("..") ||
                    mode === 0o120000 ||
                    (entry.compressedSize === 0 && entry.uncompressedSize > 0) ||
                    (entry.compressedSize > 0 && entry.uncompressedSize / entry.compressedSize > 1000)) {
                    zip.close();
                    return reject(new Error("APK contains an unsafe or oversized archive entry."));
                }
                if (entryName === "AndroidManifest.xml")
                    hasManifest = true;
                zip.readEntry();
            });
            zip.on("end", () => {
                if (!hasManifest)
                    return reject(new Error("APK archive does not contain AndroidManifest.xml."));
                resolve();
            });
            zip.readEntry();
        });
    });
}
async function digestFile(path) {
    const hash = (0, node_crypto_1.createHash)("sha256");
    for await (const chunk of (0, node_fs_1.createReadStream)(path))
        hash.update(chunk);
    return hash.digest("hex");
}
let ApiController = class ApiController {
    db;
    constructor(db) {
        this.db = db;
    }
    async health() {
        await this.db.$queryRaw `SELECT 1`;
        return { status: "ok" };
    }
    async tenant(userId, workspaceId, write = false, admin = false) {
        uuid(workspaceId, "workspaceId");
        const membership = await this.db.workspaceMember.findFirst({
            where: {
                workspaceId,
                userId,
                workspace: { status: "ACTIVE" },
            },
            select: { role: true },
        });
        if (!membership)
            missing();
        const role = membership.role;
        if (admin && !(0, security_1.canAdminister)(role))
            denied();
        if (write && !(0, security_1.canWrite)(role))
            denied();
        return { workspaceId, role };
    }
    async audit(workspaceId, actorId, action, resourceType, resourceId, requestId, metadata, tx = this.db) {
        await tx.auditLog.create({
            data: {
                workspaceId,
                actorId,
                action,
                resourceType,
                resourceId,
                requestId,
                metadata: metadata,
            },
        });
    }
    async assertActiveMember(workspaceId, userId) {
        return Boolean(await this.db.workspaceMember.findUnique({
            where: { workspaceId_userId: { workspaceId, userId } },
            select: { id: true },
        }));
    }
    async register(dto) {
        const email = dto.email.trim().toLowerCase();
        const name = cleanText(dto.name, 120);
        const passwordHash = await (await Promise.resolve().then(() => __importStar(require("bcryptjs")))).hash(dto.password, 12);
        try {
            const user = await this.db.user.create({
                data: { email, name, passwordHash },
                select: { id: true, email: true, name: true, status: true, createdAt: true },
            });
            return user;
        }
        catch (error) {
            if (isUniqueError(error))
                conflict("An account with that email already exists.");
            throw error;
        }
    }
    async login(dto, request) {
        const email = dto.email.trim().toLowerCase();
        checkRateLimit(`${request.ip}:${email}`);
        const user = await this.db.user.findUnique({ where: { email } });
        const bcrypt = await Promise.resolve().then(() => __importStar(require("bcryptjs")));
        const valid = user && (await bcrypt.compare(dto.password, user.passwordHash));
        if (!user || !valid || user.status !== "ACTIVE") {
            fail(401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
        }
        const secret = process.env.AUTH_SECRET;
        const expiresAt = new Date(Date.now() + ACCESS_TTL_SECONDS * 1000);
        const session = await this.db.session.create({
            data: { userId: user.id, expiresAt },
            select: { id: true },
        });
        return {
            accessToken: (0, security_1.signAccessToken)(secret, user.id, session.id, Math.floor(expiresAt.getTime() / 1000)),
            tokenType: "Bearer",
            expiresIn: ACCESS_TTL_SECONDS,
            user: { id: user.id, email: user.email, name: user.name },
        };
    }
    async logout(user) {
        await this.db.session.updateMany({
            where: { id: user.sessionId, userId: user.id, revokedAt: null },
            data: { revokedAt: new Date() },
        });
    }
    async forgotPassword(dto, request) {
        const email = dto.email.trim().toLowerCase();
        checkRateLimit(`${request.ip}:reset:${email}`);
        let mailer;
        try {
            mailer = (0, mailer_1.createMailer)();
        }
        catch {
            fail(503, "EMAIL_DELIVERY_UNAVAILABLE", "Password reset is temporarily unavailable.");
        }
        const user = await this.db.user.findUnique({ where: { email }, select: { id: true } });
        if (user) {
            const token = (0, security_1.opaqueToken)();
            const reset = await this.db.passwordResetToken.create({
                data: { userId: user.id, tokenHash: (0, security_1.sha256)(token), expiresAt: new Date(Date.now() + RESET_TTL_MS) },
            });
            try {
                const webOrigin = process.env.PUBLIC_WEB_URL;
                if (!webOrigin || !/^https?:\/\/[^/]+$/.test(webOrigin))
                    throw new Error("PUBLIC_WEB_URL is not configured.");
                await mailer.sendMail({
                    from: process.env.SMTP_FROM,
                    to: email,
                    subject: "Reset your AppGuard password",
                    text: `Use this one-time link within 30 minutes to reset your password:\n${webOrigin}/reset-password?token=${encodeURIComponent(token)}\n\nIf you did not request this, ignore this message.`,
                });
            }
            catch {
                await this.db.passwordResetToken.delete({ where: { id: reset.id } });
            }
        }
        return { message: "If the account exists, password reset instructions will be sent." };
    }
    async resetPassword(dto) {
        const tokenHash = (0, security_1.sha256)(dto.token);
        const reset = await this.db.passwordResetToken.findFirst({
            where: { tokenHash, consumedAt: null, expiresAt: { gt: new Date() } },
        });
        if (!reset)
            fail(400, "VALIDATION_ERROR", "The reset token is invalid or expired.");
        const passwordHash = await (await Promise.resolve().then(() => __importStar(require("bcryptjs")))).hash(dto.password, 12);
        await this.db.$transaction(async (tx) => {
            const consumed = await tx.passwordResetToken.updateMany({
                where: { id: reset.id, consumedAt: null, expiresAt: { gt: new Date() } },
                data: { consumedAt: new Date() },
            });
            if (!consumed.count)
                conflict("The reset token has already been used.");
            await tx.user.update({ where: { id: reset.userId }, data: { passwordHash } });
            await tx.session.updateMany({ where: { userId: reset.userId, revokedAt: null }, data: { revokedAt: new Date() } });
        });
    }
    async me(user) {
        return this.db.user.findUniqueOrThrow({
            where: { id: user.id },
            select: { id: true, email: true, name: true, emailVerifiedAt: true, createdAt: true },
        });
    }
    async currentUserAlias(user) {
        return this.me(user);
    }
    async createWorkspace(user, dto, request) {
        try {
            return await this.db.$transaction(async (tx) => {
                const workspace = await tx.workspace.create({
                    data: {
                        name: cleanText(dto.name, 120),
                        slug: dto.slug.toLowerCase(),
                        ownerId: user.id,
                    },
                });
                await tx.workspaceMember.create({
                    data: { workspaceId: workspace.id, userId: user.id, role: "OWNER" },
                });
                await this.audit(workspace.id, user.id, "workspace.created", "workspace", workspace.id, request.id, undefined, tx);
                return workspace;
            });
        }
        catch (error) {
            if (isUniqueError(error))
                conflict("That workspace slug is already in use.");
            throw error;
        }
    }
    async listWorkspaces(user, query) {
        const { page, pageSize } = pageParams(query);
        const where = { members: { some: { userId: user.id } }, status: "ACTIVE" };
        const [items, total] = await this.db.$transaction([
            this.db.workspace.findMany({
                where,
                include: { _count: { select: { members: true, applications: true } } },
                orderBy: { createdAt: "desc" },
                skip: (page - 1) * pageSize,
                take: pageSize,
            }),
            this.db.workspace.count({ where }),
        ]);
        return pageResult(items, page, pageSize, total);
    }
    async getWorkspace(user, workspaceId) {
        await this.tenant(user.id, workspaceId);
        return this.db.workspace.findUniqueOrThrow({
            where: { id: workspaceId },
            include: { _count: { select: { members: true, applications: true } } },
        });
    }
    async updateWorkspace(user, workspaceId, dto, request) {
        await this.tenant(user.id, workspaceId, true, true);
        const workspace = await this.db.$transaction(async (tx) => {
            const updated = await tx.workspace.update({
                where: { id: workspaceId },
                data: dto.name ? { name: cleanText(dto.name, 120) } : {},
            });
            await this.audit(workspaceId, user.id, "workspace.updated", "workspace", workspaceId, request.id, undefined, tx);
            return updated;
        });
        return workspace;
    }
    async listMembers(user, workspaceId) {
        await this.tenant(user.id, workspaceId, false, true);
        return this.db.workspaceMember.findMany({
            where: { workspaceId },
            select: { id: true, role: true, joinedAt: true, user: { select: { id: true, email: true, name: true } } },
            orderBy: { joinedAt: "asc" },
        });
    }
    async invite(user, workspaceId, dto, request) {
        await this.tenant(user.id, workspaceId, false, true);
        const email = dto.email.trim().toLowerCase();
        const token = (0, security_1.opaqueToken)();
        let mailer;
        try {
            mailer = (0, mailer_1.createMailer)();
        }
        catch {
            fail(503, "EMAIL_DELIVERY_UNAVAILABLE", "Invitations are temporarily unavailable.");
        }
        const invitation = await this.db.workspaceInvitation.create({
            data: {
                workspaceId,
                email,
                role: dto.role,
                tokenHash: (0, security_1.sha256)(token),
                invitedById: user.id,
                expiresAt: new Date(Date.now() + INVITATION_TTL_MS),
            },
            select: { id: true, email: true, role: true, expiresAt: true, createdAt: true },
        });
        try {
            const webOrigin = process.env.PUBLIC_WEB_URL;
            if (!webOrigin || !/^https?:\/\/[^/]+$/.test(webOrigin))
                throw new Error("PUBLIC_WEB_URL is not configured.");
            await mailer.sendMail({
                from: process.env.SMTP_FROM,
                to: email,
                subject: "You have been invited to AppGuard",
                text: `You have been invited to join an AppGuard workspace as ${dto.role}. Accept within 7 days:\n${webOrigin}/accept-invitation?invitationId=${encodeURIComponent(invitation.id)}&token=${encodeURIComponent(token)}`,
            });
        }
        catch {
            await this.db.workspaceInvitation.delete({ where: { id: invitation.id } });
            fail(503, "EMAIL_DELIVERY_UNAVAILABLE", "The invitation could not be delivered.");
        }
        await this.audit(workspaceId, user.id, "workspace.invitation.created", "invitation", invitation.id, request.id, { email, role: dto.role });
        return invitation;
    }
    async acceptInvitation(user, workspaceId, invitationId, body, request) {
        uuid(workspaceId, "workspaceId");
        uuid(invitationId, "invitationId");
        if (typeof body.token !== "string" || body.token.length < 32 || body.token.length > 128)
            bad("A valid invitation token is required.");
        const invitation = await this.db.workspaceInvitation.findFirst({
            where: { id: invitationId, workspaceId, acceptedAt: null, expiresAt: { gt: new Date() } },
        });
        if (!invitation || invitation.email !== user.email.toLowerCase() || !(0, security_1.safeEqual)(invitation.tokenHash, (0, security_1.sha256)(body.token)))
            missing();
        await this.db.$transaction(async (tx) => {
            await tx.workspaceMember.create({
                data: { workspaceId, userId: user.id, role: invitation.role },
            });
            await tx.workspaceInvitation.update({ where: { id: invitation.id }, data: { acceptedAt: new Date() } });
            await this.audit(workspaceId, user.id, "workspace.invitation.accepted", "invitation", invitation.id, request.id, undefined, tx);
        });
        return { accepted: true };
    }
    async changeMemberRole(user, workspaceId, memberId, dto, request) {
        await this.tenant(user.id, workspaceId, false, true);
        uuid(memberId, "memberId");
        const member = await this.db.workspaceMember.findFirst({ where: { id: memberId, workspaceId } });
        if (!member)
            missing();
        if (member.role === "OWNER")
            denied();
        return this.db.$transaction(async (tx) => {
            const updated = await tx.workspaceMember.update({ where: { id: memberId }, data: { role: dto.role } });
            await this.audit(workspaceId, user.id, "workspace.member.role_changed", "workspace_member", memberId, request.id, { previousRole: member.role, newRole: dto.role }, tx);
            return updated;
        });
    }
    async removeMember(user, workspaceId, memberId, request) {
        await this.tenant(user.id, workspaceId, false, true);
        uuid(memberId, "memberId");
        const member = await this.db.workspaceMember.findFirst({ where: { id: memberId, workspaceId } });
        if (!member)
            missing();
        if (member.role === "OWNER")
            denied();
        await this.db.$transaction(async (tx) => {
            await tx.workspaceMember.delete({ where: { id: memberId } });
            await this.audit(workspaceId, user.id, "workspace.member.removed", "workspace_member", memberId, request.id, undefined, tx);
        });
    }
    async createApplication(user, workspaceId, dto, request) {
        await this.tenant(user.id, workspaceId, true);
        return this.db.$transaction(async (tx) => {
            const application = await tx.application.create({
                data: {
                    workspaceId,
                    name: cleanText(dto.name, 120),
                    platform: dto.platform ?? "ANDROID",
                    description: dto.description ? cleanText(dto.description, 2000) : undefined,
                },
            });
            await this.audit(workspaceId, user.id, "application.created", "application", application.id, request.id, undefined, tx);
            return application;
        });
    }
    async listApplications(user, workspaceId, query) {
        await this.tenant(user.id, workspaceId);
        const { page, pageSize } = pageParams(query);
        const allowedSorts = new Set(["createdAt", "updatedAt", "name"]);
        const sortBy = query.sortBy === undefined ? "updatedAt" : String(query.sortBy);
        if (!allowedSorts.has(sortBy))
            bad("Unsupported application sort field.");
        const sortOrder = query.sortOrder === undefined ? "desc" : String(query.sortOrder);
        if (sortOrder !== "asc" && sortOrder !== "desc")
            bad("sortOrder must be asc or desc.");
        const search = query.search === undefined ? undefined : String(query.search).slice(0, 120);
        const where = {
            workspaceId,
            status: query.status === undefined ? undefined : parseApplicationStatus(String(query.status)),
            ...(search ? { name: { contains: search, mode: "insensitive" } } : {}),
        };
        const [items, total] = await this.db.$transaction([
            this.db.application.findMany({
                where,
                include: { _count: { select: { versions: true, findings: true } } },
                orderBy: { [sortBy]: sortOrder },
                skip: (page - 1) * pageSize,
                take: pageSize,
            }),
            this.db.application.count({ where }),
        ]);
        return pageResult(items, page, pageSize, total);
    }
    async getApplication(user, workspaceId, applicationId) {
        await this.tenant(user.id, workspaceId);
        uuid(applicationId, "applicationId");
        const application = await this.db.application.findFirst({
            where: { id: applicationId, workspaceId },
            include: {
                _count: { select: { versions: true, findings: true } },
                versions: { orderBy: { createdAt: "desc" }, take: 1, include: { scans: { orderBy: { createdAt: "desc" }, take: 1, select: { id: true, status: true, createdAt: true } } } },
            },
        });
        if (!application)
            missing();
        return application;
    }
    async updateApplication(user, workspaceId, applicationId, dto, request) {
        await this.tenant(user.id, workspaceId, true);
        uuid(applicationId, "applicationId");
        const existing = await this.db.application.findFirst({ where: { id: applicationId, workspaceId } });
        if (!existing)
            missing();
        const updated = await this.db.$transaction(async (tx) => {
            const value = await tx.application.update({
                where: { id: applicationId },
                data: {
                    name: dto.name ? cleanText(dto.name, 120) : undefined,
                    description: dto.description === undefined ? undefined : dto.description === null ? null : cleanText(dto.description, 2000),
                },
            });
            await this.audit(workspaceId, user.id, "application.updated", "application", applicationId, request.id, undefined, tx);
            return value;
        });
        return updated;
    }
    async archiveApplication(user, workspaceId, applicationId, request) {
        await this.tenant(user.id, workspaceId, true);
        uuid(applicationId, "applicationId");
        await this.db.$transaction(async (tx) => {
            const result = await tx.application.updateMany({
                where: { id: applicationId, workspaceId, status: "ACTIVE" },
                data: { status: "ARCHIVED" },
            });
            if (!result.count)
                missing();
            await this.audit(workspaceId, user.id, "application.archived", "application", applicationId, request.id, undefined, tx);
        });
    }
    async applicationHistory(user, workspaceId, applicationId, query) {
        await this.tenant(user.id, workspaceId);
        uuid(applicationId, "applicationId");
        const app = await this.db.application.findFirst({ where: { id: applicationId, workspaceId }, select: { id: true } });
        if (!app)
            missing();
        const { page, pageSize } = pageParams(query);
        const [items, total] = await this.db.$transaction([
            this.db.scan.findMany({ where: { workspaceId, applicationId }, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize, select: { id: true, versionId: true, status: true, createdAt: true, completedAt: true } }),
            this.db.scan.count({ where: { workspaceId, applicationId } }),
        ]);
        return pageResult(items, page, pageSize, total);
    }
    async createVersion(user, workspaceId, applicationId, dto, request) {
        await this.tenant(user.id, workspaceId, true);
        uuid(applicationId, "applicationId");
        const app = await this.db.application.findFirst({ where: { id: applicationId, workspaceId, status: "ACTIVE" } });
        if (!app)
            missing();
        return this.db.$transaction(async (tx) => {
            const version = await tx.appVersion.create({
                data: { workspaceId, applicationId, versionName: cleanText(dto.versionName, 100), versionCode: dto.versionCode, releaseLabel: dto.releaseLabel ? cleanText(dto.releaseLabel, 120) : undefined },
            });
            await this.audit(workspaceId, user.id, "version.created", "app_version", version.id, request.id, { versionCode: version.versionCode }, tx);
            return version;
        });
    }
    async listVersions(user, workspaceId, applicationId, query) {
        await this.tenant(user.id, workspaceId);
        uuid(applicationId, "applicationId");
        const app = await this.db.application.findFirst({ where: { id: applicationId, workspaceId }, select: { id: true } });
        if (!app)
            missing();
        const { page, pageSize } = pageParams(query);
        const where = { workspaceId, applicationId };
        const [items, total] = await this.db.$transaction([
            this.db.appVersion.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * pageSize, take: pageSize, include: { uploads: { where: { status: "AVAILABLE" }, select: { id: true, sha256: true, actualSize: true }, take: 1 } } }),
            this.db.appVersion.count({ where }),
        ]);
        return pageResult(items, page, pageSize, total);
    }
    async getVersion(user, workspaceId, versionId) {
        await this.tenant(user.id, workspaceId);
        uuid(versionId, "versionId");
        const version = await this.db.appVersion.findFirst({
            where: { id: versionId, workspaceId },
            include: {
                application: { select: { id: true, name: true, packageName: true } },
                uploads: { select: { id: true, status: true, actualSize: true, sha256: true, completedAt: true }, orderBy: { createdAt: "desc" }, take: 1 },
                scans: { select: { id: true, status: true, createdAt: true }, orderBy: { createdAt: "desc" }, take: 5 },
            },
        });
        if (!version)
            missing();
        return version;
    }
    async createUpload(user, workspaceId, versionId, dto, request) {
        await this.tenant(user.id, workspaceId, true);
        uuid(versionId, "versionId");
        const idempotencyKey = request.headers["idempotency-key"];
        if (typeof idempotencyKey !== "string" || !/^[A-Za-z0-9._:-]{16,128}$/.test(idempotencyKey)) {
            bad("A valid Idempotency-Key header is required for upload creation.");
        }
        if (dto.contentLength > MAX_APK_BYTES)
            fail(413, "UPLOAD_TOO_LARGE", "The APK exceeds the configured size limit.");
        const version = await this.db.appVersion.findFirst({ where: { id: versionId, workspaceId } });
        if (!version)
            missing();
        const requestHash = (0, security_1.sha256)(JSON.stringify({ versionId, fileName: dto.fileName, contentLength: dto.contentLength, contentType: dto.contentType ?? null, sha256: dto.sha256 ?? null }));
        const previous = await this.db.artifactUpload.findFirst({
            where: { workspaceId, idempotencyKey },
            select: { id: true, expiresAt: true, expectedSize: true, requestHash: true, status: true },
        });
        if (previous) {
            if (previous.requestHash !== requestHash)
                conflict("The Idempotency-Key was already used with a different upload request.");
            const base = (process.env.PUBLIC_API_URL ?? `http://localhost:${process.env.API_PORT ?? 4000}/api/v1`).replace(/\/$/, "");
            return {
                uploadId: previous.id,
                status: previous.status,
                method: "PUT",
                uploadUrl: previous.status === "PENDING" ? `${base}/uploads/${previous.id}/content` : undefined,
                expiresAt: previous.expiresAt,
                maxBytes: MAX_APK_BYTES,
                idempotentReplay: true,
            };
        }
        const token = (0, security_1.opaqueToken)();
        const base = (process.env.PUBLIC_API_URL ?? `http://localhost:${process.env.API_PORT ?? 4000}/api/v1`).replace(/\/$/, "");
        try {
            const result = await this.db.$transaction(async (tx) => {
                const now = new Date();
                const expired = await tx.artifactUpload.findMany({
                    where: { versionId, status: { in: ["PENDING", "UPLOADED"] }, expiresAt: { lte: now } },
                    select: { storageKey: true },
                });
                await tx.artifactUpload.updateMany({
                    where: { versionId, status: { in: ["PENDING", "UPLOADED"] }, expiresAt: { lte: now } },
                    data: { status: "EXPIRED" },
                });
                const active = await tx.artifactUpload.findFirst({
                    where: { versionId, status: { in: ["PENDING", "UPLOADED", "VALIDATING", "AVAILABLE"] } },
                });
                if (active)
                    conflict("This version already has an upload intent or accepted artifact.");
                const created = await tx.artifactUpload.create({
                    data: {
                        workspaceId,
                        versionId,
                        idempotencyKey,
                        requestHash,
                        expectedSize: BigInt(dto.contentLength),
                        storageKey: `${(0, node_crypto_1.randomUUID)()}.apk`,
                        tokenHash: (0, security_1.sha256)(token),
                        expiresAt: new Date(Date.now() + UPLOAD_TTL_MS),
                    },
                    select: { id: true, expiresAt: true, expectedSize: true },
                });
                await tx.appVersion.update({ where: { id: versionId }, data: { status: "UPLOADING" } });
                await this.audit(workspaceId, user.id, "artifact.upload_intent.created", "artifact_upload", created.id, request.id, { expectedSize: dto.contentLength }, tx);
                return { created, expiredKeys: expired.map((item) => item.storageKey) };
            });
            for (const key of result.expiredKeys)
                await node_fs_1.promises.rm(storagePath(key), { force: true }).catch(() => undefined);
            return {
                uploadId: result.created.id,
                method: "PUT",
                uploadUrl: `${base}/uploads/${result.created.id}/content`,
                requiredHeaders: {
                    "Content-Type": dto.contentType ?? "application/vnd.android.package-archive",
                    Authorization: `Upload ${token}`,
                },
                expiresAt: result.created.expiresAt,
                maxBytes: MAX_APK_BYTES,
            };
        }
        catch (error) {
            if (isUniqueError(error))
                conflict("This version already has an upload intent or accepted artifact.");
            throw error;
        }
    }
    async uploadBytes(uploadId, request) {
        uuid(uploadId, "uploadId");
        const auth = request.headers.authorization;
        const match = typeof auth === "string" && /^Upload ([A-Za-z0-9_-]{32,})$/.exec(auth);
        if (!match)
            fail(401, "AUTHENTICATION_REQUIRED", "A valid upload capability is required.");
        const upload = await this.db.artifactUpload.findUnique({ where: { id: uploadId } });
        if (!upload || upload.status !== "PENDING" || upload.expiresAt <= new Date() || !(0, security_1.safeEqual)(upload.tokenHash, (0, security_1.sha256)(match[1])))
            missing();
        const contentLengthHeader = request.headers["content-length"];
        if (typeof contentLengthHeader !== "string" || !/^\d+$/.test(contentLengthHeader))
            bad("A valid Content-Length header is required.");
        const contentLength = Number(contentLengthHeader);
        if (contentLength !== Number(upload.expectedSize) || contentLength > MAX_APK_BYTES) {
            fail(413, "UPLOAD_SIZE_MISMATCH", "The uploaded content length does not match the upload intent.");
        }
        const destination = storagePath(upload.storageKey);
        await node_fs_1.promises.mkdir(storageRoot(), { recursive: true, mode: 0o700 });
        const hash = (0, node_crypto_1.createHash)("sha256");
        let received = 0;
        const limiter = new node_stream_1.Transform({
            transform(chunk, _encoding, callback) {
                received += chunk.length;
                if (received > contentLength || received > MAX_APK_BYTES) {
                    callback(new Error("Upload exceeds the declared maximum size."));
                    return;
                }
                hash.update(chunk);
                callback(null, chunk);
            },
        });
        try {
            await (0, promises_1.pipeline)(request, limiter, (0, node_fs_1.createWriteStream)(destination, { flags: "wx", mode: 0o600 }));
            if (received !== contentLength)
                throw new Error("The uploaded content length did not match.");
            const updated = await this.db.$transaction(async (tx) => {
                const result = await tx.artifactUpload.updateMany({
                    where: { id: upload.id, status: "PENDING", expiresAt: { gt: new Date() } },
                    data: { status: "UPLOADED", actualSize: BigInt(received), sha256: hash.digest("hex") },
                });
                if (!result.count)
                    throw new Error("Upload intent is no longer active.");
                await this.audit(upload.workspaceId, null, "artifact.uploaded", "artifact_upload", upload.id, undefined, { size: received }, tx);
                return result;
            });
            return { uploadId: upload.id, size: received, uploaded: true };
        }
        catch (error) {
            await node_fs_1.promises.rm(destination, { force: true });
            if (error instanceof common_1.HttpException)
                throw error;
            conflict("The upload could not be accepted; create a new upload intent.");
        }
    }
    async completeUpload(user, workspaceId, versionId, dto, request) {
        await this.tenant(user.id, workspaceId, true);
        uuid(versionId, "versionId");
        uuid(dto.uploadId, "uploadId");
        const upload = await this.db.artifactUpload.findFirst({
            where: { id: dto.uploadId, workspaceId, versionId, status: "UPLOADED", expiresAt: { gt: new Date() } },
            include: { version: { select: { id: true, applicationId: true } } },
        });
        if (!upload)
            missing();
        const claimed = await this.db.artifactUpload.updateMany({
            where: { id: upload.id, status: "UPLOADED" },
            data: { status: "VALIDATING" },
        });
        if (!claimed.count)
            conflict("The upload is already being validated or has been completed.");
        await this.db.appVersion.update({ where: { id: versionId }, data: { status: "VALIDATING" } });
        try {
            const path = storagePath(upload.storageKey);
            const stats = await node_fs_1.promises.stat(path);
            if (BigInt(stats.size) !== upload.expectedSize || (await digestFile(path)) !== upload.sha256) {
                throw new Error("Artifact size or hash mismatch.");
            }
            await validateApkZip(path);
            await this.db.$transaction(async (tx) => {
                await tx.artifactUpload.update({ where: { id: upload.id }, data: { status: "AVAILABLE", completedAt: new Date() } });
                await tx.appVersion.update({ where: { id: versionId }, data: { status: "READY" } });
                await this.audit(workspaceId, user.id, "artifact.validated", "artifact_upload", upload.id, request.id, { sha256: upload.sha256, size: String(upload.actualSize) }, tx);
            });
            return { versionId, uploadId: upload.id, status: "READY", sha256: upload.sha256, size: upload.actualSize };
        }
        catch (error) {
            await this.db.$transaction(async (tx) => {
                await tx.artifactUpload.update({ where: { id: upload.id }, data: { status: "REJECTED" } });
                await tx.appVersion.update({ where: { id: versionId }, data: { status: "REJECTED" } });
                await this.audit(workspaceId, user.id, "artifact.rejected", "artifact_upload", upload.id, request.id, { reason: "APK_VALIDATION_FAILED" }, tx);
            });
            fail(422, "INVALID_APK", "The uploaded file failed APK archive validation.");
        }
    }
    async downloadArtifact(user, workspaceId, versionId, response, request) {
        await this.tenant(user.id, workspaceId);
        uuid(versionId, "versionId");
        const upload = await this.db.artifactUpload.findFirst({
            where: { workspaceId, versionId, status: "AVAILABLE" },
            orderBy: { completedAt: "desc" },
        });
        if (!upload)
            missing();
        await this.audit(workspaceId, user.id, "artifact.downloaded", "artifact_upload", upload.id, request.id);
        response.setHeader("Content-Type", "application/vnd.android.package-archive");
        response.setHeader("Content-Disposition", 'attachment; filename="application.apk"');
        response.setHeader("Cache-Control", "private, no-store");
        return response.sendFile(upload.storageKey, { root: storageRoot() });
    }
    async createScan(user, workspaceId, versionId, dto, request) {
        await this.tenant(user.id, workspaceId, true);
        uuid(versionId, "versionId");
        const key = request.headers["idempotency-key"];
        if (typeof key !== "string" || !/^[A-Za-z0-9._:-]{16,128}$/.test(key)) {
            bad("A valid Idempotency-Key header is required for scan creation.");
        }
        const engines = dto.engines ?? ["MOBSF"];
        if (engines.length < 1 || engines.length > 5 || engines.some((engine) => !PROFILE_ENGINES.has(engine)) || new Set(engines).size !== engines.length) {
            bad("One or more scan engines are not supported.");
        }
        if (engines.some((engine) => engine !== "MOBSF")) {
            fail(422, "ENGINE_NOT_AVAILABLE", "Only the MobSF engine is currently available.");
        }
        const version = await this.db.appVersion.findFirst({
            where: { id: versionId, workspaceId, status: "READY" },
            include: { application: true, uploads: { where: { status: "AVAILABLE" }, take: 1 } },
        });
        if (!version || !version.uploads[0])
            missing();
        const requestHash = (0, security_1.sha256)(JSON.stringify({ versionId, scanProfile: dto.scanProfile, engines: [...engines].sort() }));
        const previous = await this.db.scan.findFirst({ where: { workspaceId, idempotencyKey: key } });
        if (previous) {
            if (previous.requestHash !== requestHash)
                conflict("The Idempotency-Key was already used with a different request.");
            return { id: previous.id, appVersionId: previous.versionId, status: previous.status, queuedAt: previous.queuedAt, statusUrl: `/api/v1/workspaces/${workspaceId}/scans/${previous.id}` };
        }
        try {
            const scan = await this.db.$transaction(async (tx) => {
                const created = await tx.scan.create({
                    data: {
                        workspaceId,
                        applicationId: version.applicationId,
                        versionId,
                        artifactId: version.uploads[0].id,
                        requestedById: user.id,
                        status: "QUEUED",
                        scanProfile: dto.scanProfile,
                        engines: engines,
                        idempotencyKey: key,
                        requestHash,
                    },
                });
                await tx.outboxEvent.create({
                    data: {
                        workspaceId,
                        aggregateType: "scan",
                        aggregateId: created.id,
                        eventType: "scan.queued",
                        payload: { scanId: created.id, workspaceId, artifactId: version.uploads[0].id, artifactSha256: version.uploads[0].sha256 },
                    },
                });
                await this.audit(workspaceId, user.id, "scan.queued", "scan", created.id, request.id, { engines }, tx);
                return created;
            });
            return { id: scan.id, appVersionId: versionId, status: scan.status, queuedAt: scan.queuedAt, statusUrl: `/api/v1/workspaces/${workspaceId}/scans/${scan.id}` };
        }
        catch (error) {
            if (isUniqueError(error)) {
                const raced = await this.db.scan.findFirst({ where: { workspaceId, idempotencyKey: key } });
                if (raced?.requestHash === requestHash)
                    return { id: raced.id, appVersionId: versionId, status: raced.status, queuedAt: raced.queuedAt, statusUrl: `/api/v1/workspaces/${workspaceId}/scans/${raced.id}` };
                conflict("The Idempotency-Key is already in use.");
            }
            throw error;
        }
    }
    async listScans(user, workspaceId, query) {
        await this.tenant(user.id, workspaceId);
        const { page, pageSize } = pageParams(query);
        const where = {
            workspaceId,
            applicationId: query.applicationId === undefined ? undefined : uuid(String(query.applicationId), "applicationId"),
            versionId: query.appVersionId === undefined ? undefined : uuid(String(query.appVersionId), "appVersionId"),
            status: query.status === undefined ? undefined : parseScanStatus(String(query.status)),
            createdAt: {
                gte: query.createdAfter === undefined ? undefined : parseDateFilter(String(query.createdAfter)),
                lte: query.createdBefore === undefined ? undefined : parseDateFilter(String(query.createdBefore)),
            },
        };
        const [items, total] = await this.db.$transaction([
            this.db.scan.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * pageSize, take: pageSize, select: { id: true, applicationId: true, versionId: true, status: true, scanProfile: true, queuedAt: true, startedAt: true, completedAt: true, failureCode: true } }),
            this.db.scan.count({ where }),
        ]);
        return pageResult(items, page, pageSize, total);
    }
    async getScan(user, workspaceId, scanId) {
        await this.tenant(user.id, workspaceId);
        uuid(scanId, "scanId");
        const scan = await this.db.scan.findFirst({
            where: { id: scanId, workspaceId },
            include: {
                engineRuns: { select: { id: true, engineName: true, engineVersion: true, status: true, exitStatus: true, warnings: true, startedAt: true, completedAt: true } },
            },
        });
        if (!scan)
            missing();
        return scan;
    }
    async cancelScan(user, workspaceId, scanId, request) {
        await this.tenant(user.id, workspaceId, true);
        uuid(scanId, "scanId");
        const scan = await this.db.scan.findFirst({ where: { id: scanId, workspaceId } });
        if (!scan)
            missing();
        if (!(0, security_1.canTransitionScan)(scan.status, "CANCELLED"))
            conflict("A terminal scan cannot be cancelled.");
        if (scan.status === "QUEUED") {
            await this.db.$transaction(async (tx) => {
                await tx.scan.update({ where: { id: scan.id }, data: { status: "CANCELLED", completedAt: new Date() } });
                await this.audit(workspaceId, user.id, "scan.cancelled", "scan", scan.id, request.id, undefined, tx);
            });
            return { id: scan.id, status: "CANCELLED" };
        }
        await this.db.$transaction(async (tx) => {
            await tx.outboxEvent.create({
                data: { workspaceId, aggregateType: "scan", aggregateId: scan.id, eventType: "scan.cancel_requested", payload: { scanId: scan.id } },
            });
            await this.audit(workspaceId, user.id, "scan.cancel_requested", "scan", scan.id, request.id, undefined, tx);
        });
        return { id: scan.id, status: scan.status, cancellationRequested: true };
    }
    async scanFindings(user, workspaceId, scanId, query) {
        await this.tenant(user.id, workspaceId);
        uuid(scanId, "scanId");
        const scan = await this.db.scan.findFirst({ where: { id: scanId, workspaceId }, select: { id: true } });
        if (!scan)
            missing();
        const { page, pageSize } = pageParams(query);
        const where = { workspaceId, scanId };
        const [items, total] = await this.db.$transaction([
            this.db.scanFinding.findMany({ where, orderBy: [{ observedAt: "desc" }, { id: "desc" }], skip: (page - 1) * pageSize, take: pageSize, include: { finding: { select: { id: true, title: true, severity: true, status: true, fingerprintVersion: true } } } }),
            this.db.scanFinding.count({ where }),
        ]);
        return pageResult(items, page, pageSize, total);
    }
    async listFindings(user, workspaceId, query) {
        await this.tenant(user.id, workspaceId);
        const { page, pageSize } = pageParams(query);
        const allowedSorts = new Set(["createdAt", "updatedAt", "lastDetectedAt", "severity", "title"]);
        const sortBy = query.sortBy === undefined ? "lastDetectedAt" : String(query.sortBy);
        if (!allowedSorts.has(sortBy))
            bad("Unsupported finding sort field.");
        const sortOrder = query.sortOrder === undefined ? "desc" : String(query.sortOrder);
        if (sortOrder !== "asc" && sortOrder !== "desc")
            bad("sortOrder must be asc or desc.");
        const search = query.search === undefined ? undefined : String(query.search).slice(0, 120);
        const where = {
            workspaceId,
            applicationId: query.applicationId === undefined ? undefined : uuid(String(query.applicationId), "applicationId"),
            status: query.lifecycleStatus === undefined ? undefined : parseFindingStatus(String(query.lifecycleStatus)),
            severity: query.severity === undefined ? undefined : parseSeverity(String(query.severity)),
            validationStatus: query.validationStatus === undefined ? undefined : parseValidationStatus(String(query.validationStatus)),
            ...(search ? { OR: [{ title: { contains: search, mode: "insensitive" } }, { description: { contains: search, mode: "insensitive" } }] } : {}),
        };
        const [items, total] = await this.db.$transaction([
            this.db.finding.findMany({
                where,
                include: { assignedTo: { select: { id: true, name: true } }, application: { select: { id: true, name: true } } },
                orderBy: [{ [sortBy]: sortOrder }, { id: "desc" }],
                skip: (page - 1) * pageSize,
                take: pageSize,
            }),
            this.db.finding.count({ where }),
        ]);
        return pageResult(items, page, pageSize, total);
    }
    async getFinding(user, workspaceId, findingId) {
        await this.tenant(user.id, workspaceId);
        uuid(findingId, "findingId");
        const finding = await this.db.finding.findFirst({
            where: { id: findingId, workspaceId },
            include: {
                application: { select: { id: true, name: true, packageName: true } },
                assignedTo: { select: { id: true, name: true } },
                occurrences: { orderBy: { observedAt: "desc" }, take: 1, include: { scan: { select: { id: true, versionId: true, status: true } } } },
                evidence: { orderBy: { collectedAt: "desc" }, take: 5, select: { id: true, grade: true, sourceEngine: true, sourceRuleId: true, summary: true, collectedAt: true } },
                codeAssignments: { include: { securityCode: { include: { taxonomyVersion: true } } } },
                remediations: { orderBy: { createdAt: "desc" }, take: 1, select: { id: true, status: true, title: true, assignedToId: true } },
                verifications: { orderBy: { createdAt: "desc" }, take: 1, select: { id: true, outcome: true, createdAt: true } },
            },
        });
        if (!finding)
            missing();
        return finding;
    }
    async updateFinding(user, workspaceId, findingId, dto, request) {
        await this.tenant(user.id, workspaceId, true);
        uuid(findingId, "findingId");
        const updated = await this.db.$transaction(async (tx) => {
            const finding = await tx.finding.findFirst({ where: { id: findingId, workspaceId } });
            if (!finding)
                missing();
            if (dto.assignedToId)
                await this.requireAssignee(workspaceId, dto.assignedToId);
            if (dto.status) {
                if (dto.status === "FIXED")
                    fail(422, "INVALID_TRANSITION", "Finding fixes must be recorded through verification.");
                if (!(0, security_1.canTransitionFinding)(finding.status, dto.status)) {
                    fail(422, "INVALID_TRANSITION", "The requested finding status transition is not allowed.");
                }
            }
            const patch = {
                severity: dto.severity,
                validationStatus: dto.validationStatus,
                status: dto.status,
                version: { increment: 1 },
            };
            const count = await tx.finding.updateMany({ where: { id: finding.id, workspaceId, version: finding.version }, data: patch });
            if (!count.count)
                conflict("The finding was changed by another request; reload and retry.");
            if (dto.assignedToId !== undefined) {
                await tx.finding.update({ where: { id: finding.id }, data: { assignedToId: dto.assignedToId } });
            }
            const latest = await tx.finding.findUniqueOrThrow({ where: { id: finding.id } });
            await tx.findingHistory.create({
                data: {
                    findingId,
                    actorId: user.id,
                    changeType: "finding.updated",
                    previous: { status: finding.status, severity: finding.severity, validationStatus: finding.validationStatus, assignedToId: finding.assignedToId },
                    next: { status: latest.status, severity: latest.severity, validationStatus: latest.validationStatus, assignedToId: latest.assignedToId },
                    reason: cleanText(dto.reason, 1000),
                },
            });
            await this.audit(workspaceId, user.id, "finding.updated", "finding", findingId, request.id, { status: latest.status, severity: latest.severity, validationStatus: latest.validationStatus }, tx);
            return latest;
        });
        return updated;
    }
    async findingHistory(user, workspaceId, findingId, query) {
        await this.tenant(user.id, workspaceId);
        uuid(findingId, "findingId");
        const finding = await this.db.finding.findFirst({ where: { id: findingId, workspaceId }, select: { id: true } });
        if (!finding)
            missing();
        const { page, pageSize } = pageParams(query);
        const where = { findingId };
        const [items, total] = await this.db.$transaction([
            this.db.findingHistory.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize, include: { finding: { select: { workspaceId: true } } } }),
            this.db.findingHistory.count({ where }),
        ]);
        return pageResult(items.map(({ finding: _tenant, ...item }) => item), page, pageSize, total);
    }
    async findingEvidence(user, workspaceId, findingId, query) {
        await this.tenant(user.id, workspaceId);
        uuid(findingId, "findingId");
        const finding = await this.db.finding.findFirst({ where: { id: findingId, workspaceId }, select: { id: true } });
        if (!finding)
            missing();
        const { page, pageSize } = pageParams(query);
        const where = { findingId, workspaceId };
        const [items, total] = await this.db.$transaction([
            this.db.evidence.findMany({ where, orderBy: { collectedAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize, select: { id: true, grade: true, polarity: true, sourceEngine: true, sourceRuleId: true, summary: true, artifactSha256: true, limitations: true, collectedAt: true } }),
            this.db.evidence.count({ where }),
        ]);
        return pageResult(items, page, pageSize, total);
    }
    async addFindingComment(user, workspaceId, findingId, dto, request) {
        await this.tenant(user.id, workspaceId, true);
        uuid(findingId, "findingId");
        const finding = await this.db.finding.findFirst({
            where: { id: findingId, workspaceId },
            select: { id: true },
        });
        if (!finding)
            missing();
        const comment = await this.db.findingComment.create({
            data: {
                findingId,
                authorId: user.id,
                body: cleanText(dto.body, 4000),
            },
            include: { author: { select: { id: true, name: true, email: true } } },
        });
        await this.audit(workspaceId, user.id, "finding.comment.created", "finding_comment", comment.id, request.id, { findingId });
        return comment;
    }
    async findingComments(user, workspaceId, findingId, query) {
        await this.tenant(user.id, workspaceId);
        uuid(findingId, "findingId");
        const finding = await this.db.finding.findFirst({
            where: { id: findingId, workspaceId },
            select: { id: true },
        });
        if (!finding)
            missing();
        const { page, pageSize } = pageParams(query);
        const where = { findingId };
        const [items, total] = await this.db.$transaction([
            this.db.findingComment.findMany({
                where,
                orderBy: [{ createdAt: "asc" }, { id: "asc" }],
                skip: (page - 1) * pageSize,
                take: pageSize,
                include: { author: { select: { id: true, name: true } } },
            }),
            this.db.findingComment.count({ where }),
        ]);
        return pageResult(items, page, pageSize, total);
    }
    async createRemediation(user, workspaceId, findingId, dto, request) {
        await this.tenant(user.id, workspaceId, true);
        uuid(findingId, "findingId");
        const finding = await this.db.finding.findFirst({ where: { id: findingId, workspaceId }, select: { id: true } });
        if (!finding)
            missing();
        if (dto.assignedToId)
            await this.requireAssignee(workspaceId, dto.assignedToId);
        const dueAt = dto.dueAt ? parseDateFilter(dto.dueAt) : undefined;
        const remediation = await this.db.remediation.create({
            data: {
                workspaceId,
                findingId,
                title: cleanText(dto.title, 255),
                description: cleanText(dto.description, 4000),
                assignedToId: dto.assignedToId,
                dueAt,
            },
        });
        await this.audit(workspaceId, user.id, "remediation.created", "remediation", remediation.id, request.id);
        return remediation;
    }
    async listRemediations(user, workspaceId, query) {
        await this.tenant(user.id, workspaceId);
        const { page, pageSize } = pageParams(query);
        const where = { workspaceId, status: query.status === undefined ? undefined : parseRemediationStatus(String(query.status)) };
        const [items, total] = await this.db.$transaction([
            this.db.remediation.findMany({ where, orderBy: [{ updatedAt: "desc" }, { id: "desc" }], skip: (page - 1) * pageSize, take: pageSize, include: { finding: { select: { id: true, title: true, severity: true } }, assignedTo: { select: { id: true, name: true } } } }),
            this.db.remediation.count({ where }),
        ]);
        return pageResult(items, page, pageSize, total);
    }
    async getRemediation(user, workspaceId, remediationId) {
        await this.tenant(user.id, workspaceId);
        uuid(remediationId, "remediationId");
        const result = await this.db.remediation.findFirst({
            where: { id: remediationId, workspaceId },
            include: { finding: { select: { id: true, title: true, severity: true } }, assignedTo: { select: { id: true, name: true } }, comments: { orderBy: { createdAt: "asc" } } },
        });
        if (!result)
            missing();
        return result;
    }
    async updateRemediation(user, workspaceId, remediationId, dto, request) {
        await this.tenant(user.id, workspaceId, true);
        uuid(remediationId, "remediationId");
        const updated = await this.db.$transaction(async (tx) => {
            const remediation = await tx.remediation.findFirst({ where: { id: remediationId, workspaceId } });
            if (!remediation)
                missing();
            if (dto.status && !(0, security_1.canTransitionRemediation)(remediation.status, dto.status)) {
                fail(422, "INVALID_TRANSITION", "The requested remediation status transition is not allowed.");
            }
            if (dto.assignedToId)
                await this.requireAssignee(workspaceId, dto.assignedToId);
            const data = {
                status: dto.status,
                dueAt: dto.dueAt === undefined ? undefined : dto.dueAt === null ? null : parseDateFilter(dto.dueAt),
            };
            const count = await tx.remediation.updateMany({ where: { id: remediation.id, workspaceId, updatedAt: remediation.updatedAt }, data });
            if (!count.count)
                conflict("The remediation was changed by another request; reload and retry.");
            if (dto.assignedToId !== undefined) {
                await tx.remediation.update({ where: { id: remediation.id }, data: { assignedToId: dto.assignedToId } });
            }
            const latest = await tx.remediation.findUniqueOrThrow({ where: { id: remediation.id } });
            await this.audit(workspaceId, user.id, "remediation.updated", "remediation", remediation.id, request.id, { previousStatus: remediation.status, status: latest.status }, tx);
            return latest;
        });
        return updated;
    }
    async addRemediationComment(user, workspaceId, remediationId, dto, request) {
        await this.tenant(user.id, workspaceId, true);
        uuid(remediationId, "remediationId");
        const remediation = await this.db.remediation.findFirst({ where: { id: remediationId, workspaceId }, select: { id: true } });
        if (!remediation)
            missing();
        const comment = await this.db.remediationComment.create({ data: { remediationId, authorId: user.id, body: cleanText(dto.body, 4000) } });
        await this.audit(workspaceId, user.id, "remediation.comment.created", "remediation_comment", comment.id, request.id);
        return comment;
    }
    async createVerification(user, workspaceId, findingId, dto, request) {
        await this.tenant(user.id, workspaceId, true);
        uuid(findingId, "findingId");
        uuid(dto.appVersionId, "appVersionId");
        uuid(dto.scanId, "scanId");
        const created = await this.db.$transaction(async (tx) => {
            const finding = await tx.finding.findFirst({ where: { id: findingId, workspaceId } });
            const version = await tx.appVersion.findFirst({ where: { id: dto.appVersionId, workspaceId } });
            const scan = await tx.scan.findFirst({ where: { id: dto.scanId, workspaceId }, include: { artifact: true } });
            if (!finding || !version || !scan || finding.applicationId !== version.applicationId || scan.applicationId !== finding.applicationId || scan.versionId !== version.id)
                missing();
            if (scan.status !== "COMPLETED")
                fail(422, "INVALID_VERIFICATION", "Verification requires a completed scan of the target version.");
            if (dto.outcome === "FIXED") {
                const evidence = dto.conditions.supportingEvidence;
                if (dto.conditions.comparable !== true ||
                    typeof dto.conditions.comparisonMethod !== "string" ||
                    dto.conditions.comparisonMethod.trim().length < 3 ||
                    typeof dto.reviewerNotes !== "string" ||
                    dto.reviewerNotes.trim().length < 10 ||
                    !Array.isArray(evidence) ||
                    evidence.length === 0 ||
                    evidence.some((item) => !item ||
                        typeof item !== "object" ||
                        Array.isArray(item) ||
                        typeof item.summary !== "string" ||
                        item.summary.trim().length < 10 ||
                        typeof item.source !== "string" ||
                        item.source.trim().length < 2 ||
                        item.artifactSha256 !== scan.artifact.sha256)) {
                    fail(422, "INSUFFICIENT_VERIFICATION_EVIDENCE", "A fixed outcome requires reviewer notes, comparable conditions, and supporting evidence tied to the retested artifact hash.");
                }
                const stillDetected = await tx.scanFinding.findFirst({ where: { scanId: scan.id, findingId } });
                if (stillDetected)
                    fail(422, "INSUFFICIENT_VERIFICATION_EVIDENCE", "The finding is still present in the selected scan.");
            }
            const verification = await tx.verification.create({
                data: {
                    workspaceId,
                    findingId,
                    appVersionId: version.id,
                    scanId: scan.id,
                    reviewerId: user.id,
                    outcome: dto.outcome,
                    conditions: dto.conditions,
                    reviewerNotes: dto.reviewerNotes ? cleanText(dto.reviewerNotes, 2000) : undefined,
                },
            });
            if (dto.outcome === "FIXED" || dto.outcome === "REGRESSED" || dto.outcome === "REMAINS") {
                const nextStatus = dto.outcome === "FIXED" ? "FIXED" : "OPEN";
                const updated = await tx.finding.updateMany({
                    where: { id: finding.id, workspaceId, version: finding.version },
                    data: { status: nextStatus, version: { increment: 1 } },
                });
                if (!updated.count)
                    conflict("The finding was changed during verification.");
                await tx.findingHistory.create({
                    data: {
                        findingId,
                        actorId: user.id,
                        changeType: "verification.outcome",
                        previous: { status: finding.status },
                        next: { status: nextStatus, verificationId: verification.id },
                        reason: dto.reviewerNotes,
                    },
                });
            }
            await this.audit(workspaceId, user.id, "verification.created", "verification", verification.id, request.id, { findingId, outcome: dto.outcome }, tx);
            return verification;
        });
        return created;
    }
    async listVerifications(user, workspaceId, findingId, query) {
        await this.tenant(user.id, workspaceId);
        uuid(findingId, "findingId");
        const finding = await this.db.finding.findFirst({ where: { id: findingId, workspaceId }, select: { id: true } });
        if (!finding)
            missing();
        const { page, pageSize } = pageParams(query);
        const where = { findingId, workspaceId };
        const [items, total] = await this.db.$transaction([
            this.db.verification.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize, include: { appVersion: { select: { id: true, versionName: true, versionCode: true } }, scan: { select: { id: true, status: true } } } }),
            this.db.verification.count({ where }),
        ]);
        return pageResult(items, page, pageSize, total);
    }
    async getVerification(user, workspaceId, verificationId) {
        await this.tenant(user.id, workspaceId);
        uuid(verificationId, "verificationId");
        const verification = await this.db.verification.findFirst({
            where: { id: verificationId, workspaceId },
            include: { finding: { select: { id: true, title: true, status: true } }, appVersion: { select: { id: true, versionName: true, versionCode: true } }, scan: { select: { id: true, status: true } } },
        });
        if (!verification)
            missing();
        return verification;
    }
    async createReport(user, workspaceId, dto, request) {
        await this.tenant(user.id, workspaceId, true);
        const key = request.headers["idempotency-key"];
        if (typeof key !== "string" || !/^[A-Za-z0-9._:-]{16,128}$/.test(key))
            bad("A valid Idempotency-Key header is required for report creation.");
        if (!dto.applicationId && !dto.scanId)
            bad("An applicationId or scanId is required for a report.");
        const applicationId = dto.applicationId ? uuid(dto.applicationId, "applicationId") : undefined;
        const scanId = dto.scanId ? uuid(dto.scanId, "scanId") : undefined;
        const scan = scanId ? await this.db.scan.findFirst({ where: { id: scanId, workspaceId } }) : null;
        if (scanId && !scan)
            missing();
        const application = applicationId ? await this.db.application.findFirst({ where: { id: applicationId, workspaceId } }) : null;
        if (applicationId && !application)
            missing();
        if (scan && application && scan.applicationId !== application.id)
            bad("The report application and scan must refer to the same application.");
        const resolvedApplicationId = application?.id ?? scan?.applicationId;
        const requestHash = (0, security_1.sha256)(JSON.stringify(dto));
        const previous = await this.db.report.findFirst({ where: { workspaceId, idempotencyKey: key } });
        if (previous) {
            if (previous.requestHash !== requestHash)
                conflict("The Idempotency-Key was already used with a different request.");
            return { id: previous.id, status: previous.status };
        }
        const report = await this.db.$transaction(async (tx) => {
            const created = await tx.report.create({
                data: {
                    workspaceId,
                    applicationId: resolvedApplicationId,
                    scanId,
                    requestedById: user.id,
                    type: dto.type,
                    format: dto.format,
                    options: { includeEvidence: dto.includeEvidence ?? true, includeRemediation: dto.includeRemediation ?? true },
                    idempotencyKey: key,
                    requestHash,
                },
            });
            await tx.outboxEvent.create({
                data: { workspaceId, aggregateType: "report", aggregateId: created.id, eventType: "report.queued", payload: { reportId: created.id, workspaceId, format: created.format } },
            });
            await this.audit(workspaceId, user.id, "report.queued", "report", created.id, request.id, { format: dto.format, type: dto.type }, tx);
            return created;
        });
        return { id: report.id, status: report.status };
    }
    async listReports(user, workspaceId, query) {
        await this.tenant(user.id, workspaceId);
        const { page, pageSize } = pageParams(query);
        const where = { workspaceId, status: query.status === undefined ? undefined : parseReportStatus(String(query.status)) };
        const [items, total] = await this.db.$transaction([
            this.db.report.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * pageSize, take: pageSize, select: { id: true, type: true, format: true, status: true, applicationId: true, scanId: true, createdAt: true, completedAt: true, failureMessage: true } }),
            this.db.report.count({ where }),
        ]);
        return pageResult(items, page, pageSize, total);
    }
    async getReport(user, workspaceId, reportId) {
        await this.tenant(user.id, workspaceId);
        uuid(reportId, "reportId");
        const report = await this.db.report.findFirst({
            where: { id: reportId, workspaceId },
            select: { id: true, type: true, format: true, status: true, applicationId: true, scanId: true, options: true, snapshotVersion: true, failureMessage: true, createdAt: true, completedAt: true },
        });
        if (!report)
            missing();
        return report;
    }
    async downloadReport(user, workspaceId, reportId, response, request) {
        await this.tenant(user.id, workspaceId);
        uuid(reportId, "reportId");
        const report = await this.db.report.findFirst({ where: { id: reportId, workspaceId } });
        if (!report)
            missing();
        if (report.status !== "COMPLETED" || !report.storageKey)
            conflict("The report is not yet available for download.");
        await this.audit(workspaceId, user.id, "report.downloaded", "report", report.id, request.id);
        response.setHeader("Cache-Control", "private, no-store");
        response.setHeader("Content-Disposition", `attachment; filename="appguard-report.${report.format.toLowerCase()}"`);
        const mediaType = report.format === "CSV" ? "text/csv" : report.format === "PDF" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
        response.setHeader("Content-Type", mediaType);
        return response.sendFile(report.storageKey, { root: storageRoot() });
    }
    async auditLogs(user, workspaceId, query) {
        await this.tenant(user.id, workspaceId, false, true);
        const { page, pageSize } = pageParams(query);
        const where = {
            workspaceId,
            actorId: query.actorUserId === undefined ? undefined : uuid(String(query.actorUserId), "actorUserId"),
            action: query.action === undefined ? undefined : cleanText(String(query.action), 100),
            resourceType: query.resourceType === undefined ? undefined : cleanText(String(query.resourceType), 80),
            resourceId: query.resourceId === undefined ? undefined : uuid(String(query.resourceId), "resourceId"),
            createdAt: {
                gte: query.createdAfter === undefined ? undefined : parseDateFilter(String(query.createdAfter)),
                lte: query.createdBefore === undefined ? undefined : parseDateFilter(String(query.createdBefore)),
            },
        };
        const [items, total] = await this.db.$transaction([
            this.db.auditLog.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * pageSize, take: pageSize, include: { actor: { select: { id: true, email: true, name: true } } } }),
            this.db.auditLog.count({ where }),
        ]);
        return pageResult(items, page, pageSize, total);
    }
    async nextWorkerScan(request) {
        this.requireWorker(request);
        const scan = await this.db.scan.findFirst({
            where: { status: "QUEUED" },
            orderBy: [{ queuedAt: "asc" }, { id: "asc" }],
            include: {
                application: { select: { id: true, name: true, packageName: true } },
                version: { select: { id: true, versionName: true, versionCode: true } },
                artifact: { select: { id: true, storageKey: true, sha256: true, actualSize: true, status: true } },
            },
        });
        if (!scan)
            return { scan: null };
        if (scan.artifact.status !== "AVAILABLE" || !scan.artifact.sha256) {
            await this.db.$transaction(async (tx) => {
                const failed = await tx.scan.updateMany({
                    where: { id: scan.id, status: "QUEUED" },
                    data: {
                        status: "FAILED",
                        completedAt: new Date(),
                        failureCode: "ARTIFACT_NOT_AVAILABLE",
                        failureMessage: "The scan artifact was not accepted.",
                    },
                });
                if (failed.count) {
                    await this.audit(scan.workspaceId, null, "scan.failed", "scan", scan.id, undefined, { failureCode: "ARTIFACT_NOT_AVAILABLE" }, tx);
                }
            });
            return { scan: null };
        }
        const claimed = await this.db.$transaction(async (tx) => {
            const result = await tx.scan.updateMany({
                where: { id: scan.id, status: "QUEUED" },
                data: { status: "UPLOAD_VALIDATING", startedAt: new Date() },
            });
            if (!result.count)
                return false;
            await tx.outboxEvent.create({
                data: {
                    workspaceId: scan.workspaceId,
                    aggregateType: "scan",
                    aggregateId: scan.id,
                    eventType: "scan.worker_claimed",
                    payload: { scanId: scan.id },
                },
            });
            await this.audit(scan.workspaceId, null, "scan.worker_claimed", "scan", scan.id, undefined, undefined, tx);
            return true;
        });
        if (!claimed)
            return { scan: null };
        return {
            scan: {
                id: scan.id,
                workspaceId: scan.workspaceId,
                applicationId: scan.applicationId,
                versionId: scan.versionId,
                scanProfile: scan.scanProfile,
                engines: scan.engines,
                artifact: {
                    id: scan.artifact.id,
                    sha256: scan.artifact.sha256,
                    size: scan.artifact.actualSize ? String(scan.artifact.actualSize) : null,
                },
                application: scan.application,
                version: scan.version,
            },
        };
    }
    async downloadWorkerArtifact(scanId, request, response) {
        this.requireWorker(request);
        uuid(scanId, "scanId");
        const scan = await this.db.scan.findFirst({
            where: { id: scanId },
            include: { artifact: { select: { storageKey: true, sha256: true, status: true } } },
        });
        if (!scan || scan.artifact.status !== "AVAILABLE")
            missing();
        response.setHeader("Cache-Control", "private, no-store");
        response.setHeader("Content-Type", "application/vnd.android.package-archive");
        response.setHeader("X-Artifact-SHA256", scan.artifact.sha256 ?? "");
        return response.sendFile(scan.artifact.storageKey, { root: storageRoot() });
    }
    async workerStage(scanId, body, request) {
        this.requireWorker(request);
        uuid(scanId, "scanId");
        if (!["UPLOAD_VALIDATING", "EXTRACTING_METADATA", "RUNNING"].includes(String(body.status)))
            bad("Unsupported worker scan stage.");
        const scan = await this.db.scan.findUnique({ where: { id: scanId } });
        if (!scan)
            missing();
        const status = body.status;
        if (!(0, security_1.canTransitionScan)(scan.status, status))
            conflict("The scan stage transition is not allowed.");
        const result = await this.db.scan.updateMany({
            where: { id: scanId, status: scan.status },
            data: { status, startedAt: status === "UPLOAD_VALIDATING" ? new Date() : undefined },
        });
        if (!result.count)
            conflict("The scan stage changed concurrently.");
        return { scanId, status };
    }
    async workerResults(scanId, dto, request) {
        this.requireWorker(request);
        uuid(scanId, "scanId");
        if ((dto.findings?.length ?? 0) > 1000 || (dto.warnings?.length ?? 0) > 100)
            bad("Worker result exceeds bounded limits.");
        const scan = await this.db.scan.findUnique({
            where: { id: scanId },
            include: { application: true, artifact: true, version: true },
        });
        if (!scan)
            missing();
        if (["COMPLETED", "FAILED", "CANCELLED", "TIMED_OUT"].includes(scan.status)) {
            const findingCount = await this.db.scanFinding.count({ where: { scanId } });
            return { scanId, status: scan.status, findingCount };
        }
        const target = dto.status;
        if (!(0, security_1.canTransitionScan)(scan.status, target)) {
            conflict("The worker result is not allowed from the current scan state.");
        }
        if (target === "COMPLETED" && scan.status !== "RUNNING") {
            conflict("A scan can only complete while running.");
        }
        if (dto.status === "COMPLETED" &&
            (!dto.findings ||
                !dto.packageName ||
                !/^[A-Za-z0-9_]+(?:\.[A-Za-z0-9_]+)+$/.test(dto.packageName) ||
                !dto.versionName ||
                dto.versionCode === undefined)) {
            bad("Completed scan results require APK-extracted package/version metadata and a findings array.");
        }
        if (dto.status === "CANCELLED" && dto.findings?.length)
            bad("Cancelled scans cannot persist findings.");
        if (dto.findings?.length && !dto.engineRuns?.length)
            bad("Finding occurrences require engine-run provenance.");
        const engineRuns = normalizeWorkerEngineRuns(dto.engineRuns, scan.engines, dto.status === "COMPLETED");
        const normalized = dto.findings?.map((item) => normalizeWorkerFinding(item, dto.packageName ?? scan.application.packageName ?? ""));
        if (dto.status === "COMPLETED") {
            if ((scan.application.packageName && scan.application.packageName !== dto.packageName) ||
                scan.version.versionCode !== dto.versionCode ||
                scan.version.versionName !== dto.versionName) {
                fail(422, "APK_METADATA_MISMATCH", "APK-extracted package or version metadata does not match the registered application version.");
            }
            if ((dto.findings ?? []).some((item) => item.packageName !== undefined && item.packageName !== dto.packageName)) {
                bad("Finding package identity does not match the APK metadata.");
            }
        }
        await this.db.$transaction(async (tx) => {
            const engineRunIds = new Map();
            for (const engineOutput of engineRuns) {
                const run = await tx.scanEngineRun.upsert({
                    where: { scanId_engineName: { scanId, engineName: engineOutput.engineName } },
                    create: {
                        scanId,
                        engineName: engineOutput.engineName,
                        engineVersion: engineOutput.engineVersion,
                        profile: scan.scanProfile,
                        status: engineOutput.status,
                        config: scan.engines,
                        apkSha256: scan.artifact.sha256 ?? "",
                        exitStatus: engineOutput.exitStatus,
                        warnings: engineOutput.warnings,
                        startedAt: scan.startedAt ?? scan.queuedAt,
                        completedAt: new Date(),
                    },
                    update: {
                        engineVersion: engineOutput.engineVersion,
                        status: engineOutput.status,
                        exitStatus: engineOutput.exitStatus,
                        warnings: engineOutput.warnings,
                        completedAt: new Date(),
                    },
                    select: { id: true },
                });
                engineRunIds.set(engineOutput.engineName, run.id);
            }
            if (normalized) {
                for (const item of normalized) {
                    const engineOutput = engineRuns.find((run) => run.engineName === item.engineName);
                    if (!engineRunIds.has(item.engineName) || !engineOutput || !["COMPLETED", "PARTIAL"].includes(engineOutput.status)) {
                        bad("Finding engine is missing a successful or partial engine-run record.");
                    }
                    const fingerprint = (0, security_1.stableFingerprint)({ packageName: scan.application.packageName ?? item.packageName, engine: item.engineName, ruleId: item.ruleId, component: item.component, location: item.location });
                    let finding = await tx.finding.findUnique({
                        where: { applicationId_fingerprintVersion_fingerprint: { applicationId: scan.applicationId, fingerprintVersion: 1, fingerprint } },
                    });
                    if (!finding) {
                        finding = await tx.finding.create({
                            data: {
                                workspaceId: scan.workspaceId,
                                applicationId: scan.applicationId,
                                fingerprint,
                                fingerprintVersion: 1,
                                title: item.title,
                                description: item.description,
                                severity: item.severity,
                                exploitability: item.exploitability,
                                validationStatus: item.validationStatus,
                                firstDetectedAt: new Date(),
                                lastDetectedAt: new Date(),
                            },
                        });
                    }
                    else {
                        const wasResolved = finding.status === "FIXED" || finding.status === "ARCHIVED";
                        const priorStatus = finding.status;
                        finding = await tx.finding.update({
                            where: { id: finding.id },
                            data: {
                                title: item.title,
                                description: item.description,
                                lastDetectedAt: new Date(),
                                status: wasResolved ? "OPEN" : undefined,
                                version: { increment: 1 },
                            },
                        });
                        if (wasResolved) {
                            await tx.findingHistory.create({
                                data: { findingId: finding.id, changeType: "finding.reopened_by_scan", previous: { status: priorStatus }, next: { status: "OPEN", scanId } },
                            });
                        }
                    }
                    const taxonomy = await tx.taxonomyVersion.upsert({
                        where: { name_version: { name: "APPGUARD-CORE", version: "1.0" } },
                        create: { name: "APPGUARD-CORE", version: "1.0" },
                        update: {},
                    });
                    const codeNames = item.primaryCode
                        ? [item.primaryCode, ...item.secondaryCodes]
                        : ["APPGUARD-UNKNOWN"];
                    for (const codeName of [...new Set(codeNames)].slice(0, 11)) {
                        const securityCode = await tx.securityCode.upsert({
                            where: { taxonomyVersionId_code: { taxonomyVersionId: taxonomy.id, code: codeName } },
                            create: { taxonomyVersionId: taxonomy.id, code: codeName, title: codeName === "APPGUARD-UNKNOWN" ? "Unclassified finding" : codeName },
                            update: {},
                        });
                        await tx.findingCodeAssignment.upsert({
                            where: {
                                findingId_securityCodeId_source: {
                                    findingId: finding.id,
                                    securityCodeId: securityCode.id,
                                    source: "ENGINE",
                                },
                            },
                            create: {
                                findingId: finding.id,
                                securityCodeId: securityCode.id,
                                source: "ENGINE",
                                confidence: item.confidence ?? null,
                            },
                            update: {
                                confidence: item.confidence ?? null,
                            },
                        });
                    }
                    const occurrenceKey = (0, security_1.sha256)(`${item.engineName}\0${item.ruleId}\0${item.location ?? ""}`).slice(0, 64);
                    const occurrence = await tx.scanFinding.upsert({
                        where: { scanId_findingId_occurrenceKey: { scanId, findingId: finding.id, occurrenceKey } },
                        create: {
                            workspaceId: scan.workspaceId,
                            scanId,
                            findingId: finding.id,
                            engineRunId: engineRunIds.get(item.engineName),
                            occurrenceKey,
                            confidence: item.confidence,
                            limitations: item.limitations,
                        },
                        update: {},
                    });
                    if (item.evidence) {
                        const priorEvidence = await tx.evidence.findFirst({
                            where: { scanFindingId: occurrence.id, sourceEngine: item.engineName, sourceRuleId: item.ruleId, summary: item.evidence.summary },
                            select: { id: true },
                        });
                        if (!priorEvidence) {
                            await tx.evidence.create({
                                data: {
                                    workspaceId: scan.workspaceId,
                                    findingId: finding.id,
                                    scanFindingId: occurrence.id,
                                    sourceEngine: item.engineName,
                                    sourceRuleId: item.ruleId,
                                    grade: item.evidence.grade,
                                    polarity: item.evidence.polarity,
                                    summary: item.evidence.summary,
                                    extractedValue: item.evidence.extractedValue,
                                    artifactSha256: scan.artifact.sha256 ?? "",
                                    limitations: item.limitations,
                                },
                            });
                        }
                    }
                    if (dto.status === "COMPLETED") {
                        await tx.application.update({
                            where: { id: scan.applicationId },
                            data: { packageName: dto.packageName },
                        });
                        await tx.appVersion.update({
                            where: { id: scan.versionId },
                            data: {
                                extractedPackage: dto.packageName,
                                extractedVersion: dto.versionName,
                                extractedCode: dto.versionCode,
                            },
                        });
                    }
                }
            }
            const transitioned = await tx.scan.updateMany({
                where: { id: scanId, status: scan.status },
                data: {
                    status: target,
                    completedAt: new Date(),
                    failureCode: target === "COMPLETED" ? null : target,
                    failureMessage: target === "COMPLETED" ? null : (dto.warnings?.[0] ?? "Worker terminated the scan."),
                },
            });
            if (!transitioned.count)
                conflict("The scan result was already committed.");
            await tx.outboxEvent.create({
                data: { workspaceId: scan.workspaceId, aggregateType: "scan", aggregateId: scanId, eventType: `scan.${target.toLowerCase()}`, payload: { scanId, status: target, findingCount: normalized?.length ?? 0 } },
            });
            await this.audit(scan.workspaceId, null, "scan.worker_completed", "scan", scanId, undefined, { status: target, findingCount: normalized?.length ?? 0 }, tx);
        });
        return { scanId, status: dto.status, findingCount: normalized?.length ?? 0 };
    }
    async workerCompleteReport(reportId, dto, request) {
        this.requireWorker(request);
        uuid(reportId, "reportId");
        const report = await this.db.report.findUnique({ where: { id: reportId } });
        if (!report)
            missing();
        if (report.status === "COMPLETED") {
            return { reportId, status: "COMPLETED", idempotentReplay: true };
        }
        if (report.status !== "QUEUED" && report.status !== "GENERATING")
            missing();
        const buffer = Buffer.from(dto.contentBase64, "base64");
        if (!buffer.length || buffer.length > 5 * 1024 * 1024 || buffer.toString("base64") !== dto.contentBase64)
            bad("The report artifact is invalid or too large.");
        if (report.format === "PDF" && buffer.subarray(0, 5).toString() !== "%PDF-")
            bad("The PDF report signature is invalid.");
        if (report.format === "CSV" && buffer.includes(0))
            bad("The CSV report contains invalid binary content.");
        const key = `${report.id}.${report.format.toLowerCase()}`;
        await node_fs_1.promises.mkdir(storageRoot(), { recursive: true, mode: 0o700 });
        await node_fs_1.promises.writeFile(storagePath(key), buffer, { flag: "wx", mode: 0o600 });
        await this.db.$transaction(async (tx) => {
            await tx.report.update({
                where: { id: report.id },
                data: { status: "COMPLETED", storageKey: key, completedAt: new Date(), failureMessage: null },
            });
            await this.audit(report.workspaceId, null, "report.worker_completed", "report", report.id, undefined, { format: report.format }, tx);
        });
        return { reportId, status: "COMPLETED" };
    }
    requireWorker(request) {
        const secret = process.env.WORKER_TOKEN;
        const authorization = request.headers.authorization;
        const provided = typeof authorization === "string" && /^Bearer ([^\s]+)$/.exec(authorization)?.[1];
        if (!secret || secret.length < 32 || !provided || !(0, security_1.safeEqual)(provided, secret)) {
            fail(401, "AUTHENTICATION_REQUIRED", "Worker authentication is required.");
        }
    }
    async requireAssignee(workspaceId, userId) {
        uuid(userId, "userId");
        if (!(await this.assertActiveMember(workspaceId, userId)))
            bad("Assignee must be an active workspace member.");
    }
};
exports.ApiController = ApiController;
__decorate([
    (0, http_1.Public)(),
    (0, common_1.Get)("health"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "health", null);
__decorate([
    (0, http_1.Public)(),
    (0, common_1.Post)("auth/register"),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [dto_1.RegisterDto]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "register", null);
__decorate([
    (0, http_1.Public)(),
    (0, common_1.Post)("auth/login"),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [dto_1.LoginDto, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "login", null);
__decorate([
    (0, common_1.Post)("auth/logout"),
    (0, common_1.HttpCode)(204),
    __param(0, (0, http_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "logout", null);
__decorate([
    (0, http_1.Public)(),
    (0, common_1.Post)("auth/forgot-password"),
    (0, common_1.HttpCode)(202),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [dto_1.ResetRequestDto, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "forgotPassword", null);
__decorate([
    (0, http_1.Public)(),
    (0, common_1.Post)("auth/reset-password"),
    (0, common_1.HttpCode)(204),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [dto_1.ResetPasswordDto]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "resetPassword", null);
__decorate([
    (0, common_1.Get)("auth/me"),
    __param(0, (0, http_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "me", null);
__decorate([
    (0, common_1.Get)("users/me"),
    __param(0, (0, http_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "currentUserAlias", null);
__decorate([
    (0, common_1.Post)("workspaces"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, dto_1.CreateWorkspaceDto, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "createWorkspace", null);
__decorate([
    (0, common_1.Get)("workspaces"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "listWorkspaces", null);
__decorate([
    (0, common_1.Get)("workspaces/:workspaceId"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "getWorkspace", null);
__decorate([
    (0, common_1.Patch)("workspaces/:workspaceId"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, dto_1.UpdateWorkspaceDto, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "updateWorkspace", null);
__decorate([
    (0, common_1.Get)("workspaces/:workspaceId/members"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "listMembers", null);
__decorate([
    (0, common_1.Post)("workspaces/:workspaceId/invitations"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, dto_1.InviteMemberDto, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "invite", null);
__decorate([
    (0, common_1.Post)("workspaces/:workspaceId/invitations/:invitationId/accept"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("invitationId")),
    __param(3, (0, common_1.Body)()),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, dto_1.AcceptInvitationDto, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "acceptInvitation", null);
__decorate([
    (0, common_1.Patch)("workspaces/:workspaceId/members/:memberId"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("memberId")),
    __param(3, (0, common_1.Body)()),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, dto_1.ChangeRoleDto, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "changeMemberRole", null);
__decorate([
    (0, common_1.Delete)("workspaces/:workspaceId/members/:memberId"),
    (0, common_1.HttpCode)(204),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("memberId")),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "removeMember", null);
__decorate([
    (0, common_1.Post)("workspaces/:workspaceId/applications"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, dto_1.CreateApplicationDto, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "createApplication", null);
__decorate([
    (0, common_1.Get)("workspaces/:workspaceId/applications"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "listApplications", null);
__decorate([
    (0, common_1.Get)("workspaces/:workspaceId/applications/:applicationId"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("applicationId")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "getApplication", null);
__decorate([
    (0, common_1.Patch)("workspaces/:workspaceId/applications/:applicationId"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("applicationId")),
    __param(3, (0, common_1.Body)()),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, dto_1.UpdateApplicationDto, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "updateApplication", null);
__decorate([
    (0, common_1.Delete)("workspaces/:workspaceId/applications/:applicationId"),
    (0, common_1.HttpCode)(204),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("applicationId")),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "archiveApplication", null);
__decorate([
    (0, common_1.Get)("workspaces/:workspaceId/applications/:applicationId/history"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("applicationId")),
    __param(3, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "applicationHistory", null);
__decorate([
    (0, common_1.Post)("workspaces/:workspaceId/applications/:applicationId/versions"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("applicationId")),
    __param(3, (0, common_1.Body)()),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, dto_1.CreateVersionDto, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "createVersion", null);
__decorate([
    (0, common_1.Get)("workspaces/:workspaceId/applications/:applicationId/versions"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("applicationId")),
    __param(3, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "listVersions", null);
__decorate([
    (0, common_1.Get)("workspaces/:workspaceId/versions/:versionId"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("versionId")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "getVersion", null);
__decorate([
    (0, common_1.Post)("workspaces/:workspaceId/versions/:versionId/upload"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("versionId")),
    __param(3, (0, common_1.Body)()),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, dto_1.CreateUploadDto, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "createUpload", null);
__decorate([
    (0, http_1.Public)(),
    (0, common_1.Put)("uploads/:uploadId/content"),
    (0, common_1.HttpCode)(201),
    __param(0, (0, common_1.Param)("uploadId")),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "uploadBytes", null);
__decorate([
    (0, common_1.Post)("workspaces/:workspaceId/versions/:versionId/upload/complete"),
    (0, common_1.HttpCode)(202),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("versionId")),
    __param(3, (0, common_1.Body)()),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, dto_1.CompleteUploadDto, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "completeUpload", null);
__decorate([
    (0, common_1.Get)("workspaces/:workspaceId/versions/:versionId/artifact"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("versionId")),
    __param(3, (0, common_1.Res)()),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "downloadArtifact", null);
__decorate([
    (0, common_1.Post)("workspaces/:workspaceId/versions/:versionId/scans"),
    (0, common_1.HttpCode)(202),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("versionId")),
    __param(3, (0, common_1.Body)()),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, dto_1.CreateScanDto, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "createScan", null);
__decorate([
    (0, common_1.Get)("workspaces/:workspaceId/scans"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "listScans", null);
__decorate([
    (0, common_1.Get)("workspaces/:workspaceId/scans/:scanId"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("scanId")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "getScan", null);
__decorate([
    (0, common_1.Post)("workspaces/:workspaceId/scans/:scanId/cancel"),
    (0, common_1.HttpCode)(202),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("scanId")),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "cancelScan", null);
__decorate([
    (0, common_1.Get)("workspaces/:workspaceId/scans/:scanId/findings"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("scanId")),
    __param(3, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "scanFindings", null);
__decorate([
    (0, common_1.Get)("workspaces/:workspaceId/findings"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "listFindings", null);
__decorate([
    (0, common_1.Get)("workspaces/:workspaceId/findings/:findingId"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("findingId")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "getFinding", null);
__decorate([
    (0, common_1.Patch)("workspaces/:workspaceId/findings/:findingId"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("findingId")),
    __param(3, (0, common_1.Body)()),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, dto_1.UpdateFindingDto, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "updateFinding", null);
__decorate([
    (0, common_1.Get)("workspaces/:workspaceId/findings/:findingId/history"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("findingId")),
    __param(3, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "findingHistory", null);
__decorate([
    (0, common_1.Get)("workspaces/:workspaceId/findings/:findingId/evidence"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("findingId")),
    __param(3, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "findingEvidence", null);
__decorate([
    (0, common_1.Post)("workspaces/:workspaceId/findings/:findingId/comments"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("findingId")),
    __param(3, (0, common_1.Body)()),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, dto_1.CommentDto, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "addFindingComment", null);
__decorate([
    (0, common_1.Get)("workspaces/:workspaceId/findings/:findingId/comments"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("findingId")),
    __param(3, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "findingComments", null);
__decorate([
    (0, common_1.Post)("workspaces/:workspaceId/findings/:findingId/remediations"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("findingId")),
    __param(3, (0, common_1.Body)()),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, dto_1.CreateRemediationDto, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "createRemediation", null);
__decorate([
    (0, common_1.Get)("workspaces/:workspaceId/remediations"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "listRemediations", null);
__decorate([
    (0, common_1.Get)("workspaces/:workspaceId/remediations/:remediationId"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("remediationId")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "getRemediation", null);
__decorate([
    (0, common_1.Patch)("workspaces/:workspaceId/remediations/:remediationId"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("remediationId")),
    __param(3, (0, common_1.Body)()),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, dto_1.UpdateRemediationDto, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "updateRemediation", null);
__decorate([
    (0, common_1.Post)("workspaces/:workspaceId/remediations/:remediationId/comments"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("remediationId")),
    __param(3, (0, common_1.Body)()),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, dto_1.CommentDto, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "addRemediationComment", null);
__decorate([
    (0, common_1.Post)("workspaces/:workspaceId/findings/:findingId/verifications"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("findingId")),
    __param(3, (0, common_1.Body)()),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, dto_1.CreateVerificationDto, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "createVerification", null);
__decorate([
    (0, common_1.Get)("workspaces/:workspaceId/findings/:findingId/verifications"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("findingId")),
    __param(3, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "listVerifications", null);
__decorate([
    (0, common_1.Get)("workspaces/:workspaceId/verifications/:verificationId"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("verificationId")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "getVerification", null);
__decorate([
    (0, common_1.Post)("workspaces/:workspaceId/reports"),
    (0, common_1.HttpCode)(202),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, dto_1.CreateReportDto, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "createReport", null);
__decorate([
    (0, common_1.Get)("workspaces/:workspaceId/reports"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "listReports", null);
__decorate([
    (0, common_1.Get)("workspaces/:workspaceId/reports/:reportId"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("reportId")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "getReport", null);
__decorate([
    (0, common_1.Get)("workspaces/:workspaceId/reports/:reportId/download"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Param)("reportId")),
    __param(3, (0, common_1.Res)()),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "downloadReport", null);
__decorate([
    (0, common_1.Get)("workspaces/:workspaceId/audit-logs"),
    __param(0, (0, http_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("workspaceId")),
    __param(2, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "auditLogs", null);
__decorate([
    (0, http_1.Public)(),
    (0, common_1.Get)("internal/v1/scans/next"),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "nextWorkerScan", null);
__decorate([
    (0, http_1.Public)(),
    (0, common_1.Get)("internal/v1/scans/:scanId/artifact"),
    __param(0, (0, common_1.Param)("scanId")),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "downloadWorkerArtifact", null);
__decorate([
    (0, http_1.Public)(),
    (0, common_1.Post)("internal/v1/scans/:scanId/stage"),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Param)("scanId")),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "workerStage", null);
__decorate([
    (0, http_1.Public)(),
    (0, common_1.Post)("internal/v1/scans/:scanId/results"),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Param)("scanId")),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.WorkerResultDto, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "workerResults", null);
__decorate([
    (0, http_1.Public)(),
    (0, common_1.Post)("internal/v1/reports/:reportId/complete"),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Param)("reportId")),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.WorkerReportDto, Object]),
    __metadata("design:returntype", Promise)
], ApiController.prototype, "workerCompleteReport", null);
exports.ApiController = ApiController = __decorate([
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService])
], ApiController);
function isUniqueError(error) {
    return Boolean(error && typeof error === "object" && "code" in error && error.code === "P2002");
}
function parseDateFilter(value) {
    if (!/^\d{4}-\d{2}-\d{2}T/.test(value))
        bad("Dates must be ISO 8601 timestamps.");
    const date = new Date(value);
    if (!Number.isFinite(date.getTime()))
        bad("Invalid timestamp.");
    return date;
}
function parseApplicationStatus(value) {
    if (value !== "ACTIVE" && value !== "ARCHIVED")
        bad("Unsupported application status.");
    return value;
}
function parseScanStatus(value) {
    if (!["QUEUED", "UPLOAD_VALIDATING", "EXTRACTING_METADATA", "RUNNING", "COMPLETED", "FAILED", "CANCELLED", "TIMED_OUT"].includes(value))
        bad("Unsupported scan status.");
    return value;
}
function parseFindingStatus(value) {
    if (!["OPEN", "ACCEPTED_RISK", "FIXED", "FALSE_POSITIVE", "INCONCLUSIVE", "ARCHIVED"].includes(value))
        bad("Unsupported finding status.");
    return value;
}
function parseSeverity(value) {
    if (!severityValues.has(value))
        bad("Unsupported severity.");
    return value;
}
function parseValidationStatus(value) {
    if (!["UNREVIEWED", "POTENTIAL", "OBSERVED", "CONFIRMED", "INCONCLUSIVE"].includes(value))
        bad("Unsupported validation status.");
    return value;
}
function parseRemediationStatus(value) {
    if (!["OPEN", "IN_PROGRESS", "BLOCKED", "READY_FOR_VERIFICATION", "COMPLETED", "CANCELLED"].includes(value))
        bad("Unsupported remediation status.");
    return value;
}
function parseReportStatus(value) {
    if (!["QUEUED", "GENERATING", "COMPLETED", "FAILED", "EXPIRED"].includes(value))
        bad("Unsupported report status.");
    return value;
}
function normalizeWorkerFinding(input, packageName) {
    const item = input;
    const requiredString = (key, max) => {
        if (typeof item[key] !== "string")
            bad(`Worker finding ${key} must be a string.`);
        return cleanText(item[key], max);
    };
    const engineName = requiredString("engineName", 80);
    if (!PROFILE_ENGINES.has(engineName))
        bad("Worker submitted an unsupported engine.");
    const ruleId = requiredString("ruleId", 120);
    const title = (0, security_1.redactSensitiveText)(requiredString("title", 255), 255);
    const description = (0, security_1.redactSensitiveText)(requiredString("description", 4000), 4000);
    const primaryCode = item.primaryCode === undefined ? undefined : cleanText(String(item.primaryCode), 40).toUpperCase();
    const secondaryCodes = item.secondaryCodes === undefined
        ? []
        : Array.isArray(item.secondaryCodes)
            ? item.secondaryCodes.map((code) => cleanText(String(code), 40).toUpperCase()).slice(0, 10)
            : (() => { bad("Worker secondaryCodes must be an array."); })();
    const severity = parseSeverity(String(item.severity));
    const exploitability = item.exploitability === undefined ? "UNKNOWN" : String(item.exploitability);
    if (!["CONFIRMED", "CONDITIONAL", "UNKNOWN"].includes(exploitability))
        bad("Unsupported exploitability.");
    const validationStatus = item.validationStatus === undefined ? "POTENTIAL" : String(item.validationStatus);
    const validValidation = parseValidationStatus(validationStatus);
    const component = item.component === undefined ? undefined : (0, security_1.redactSensitiveText)(String(item.component), 255);
    const location = item.location === undefined ? undefined : (0, security_1.redactSensitiveText)(String(item.location), 500);
    const findingPackage = item.packageName === undefined ? packageName : cleanText(String(item.packageName), 255);
    if (!findingPackage)
        bad("Worker findings must include the package identity extracted from the APK.");
    if (packageName && findingPackage !== packageName)
        bad("Worker finding package identity does not match the scan APK.");
    const confidence = item.confidence === undefined ? undefined : Number(item.confidence);
    if (confidence !== undefined && (!Number.isFinite(confidence) || confidence < 0 || confidence > 1))
        bad("Worker confidence must be between 0 and 1.");
    const limitations = item.limitations === undefined ? undefined : cleanText(String(item.limitations), 1000);
    let evidence;
    if (item.evidence !== undefined) {
        if (!item.evidence || typeof item.evidence !== "object" || Array.isArray(item.evidence))
            bad("Worker evidence must be an object.");
        const value = item.evidence;
        const grade = String(value.grade);
        const polarity = String(value.polarity ?? "SUPPORTS");
        if (!evidenceGrades.has(grade) || !["SUPPORTS", "CONTRADICTS"].includes(polarity))
            bad("Worker evidence grade or polarity is invalid.");
        evidence = {
            idempotencyKey: (0, security_1.sha256)(`${engineName}\0${ruleId}\0${location ?? ""}\0${String(value.summary)}`).slice(0, 36),
            grade: grade,
            polarity: polarity,
            summary: (0, security_1.redactSensitiveText)(String(value.summary ?? ""), 1000),
            extractedValue: value.extractedValue === undefined ? undefined : (0, security_1.redactSensitiveText)(String(value.extractedValue), 4000),
        };
    }
    return {
        engineName,
        ruleId,
        packageName: findingPackage,
        title,
        description,
        primaryCode,
        secondaryCodes,
        severity,
        exploitability: exploitability,
        validationStatus: validValidation,
        component,
        location,
        confidence,
        limitations,
        evidence,
    };
}
function normalizeWorkerEngineRuns(values, requestedEngines, complete) {
    if (complete && !values)
        bad("A completed scan must record every requested engine run.");
    const runs = values ?? [];
    const seen = new Set();
    const normalized = runs.map((run) => {
        const engineName = cleanText(run.engineName, 80);
        if (!PROFILE_ENGINES.has(engineName) || !requestedEngines.includes(engineName) || seen.has(engineName)) {
            bad("Worker engine-run provenance is unsupported, unrequested, or duplicated.");
        }
        seen.add(engineName);
        const status = run.status;
        if (!["COMPLETED", "PARTIAL", "FAILED", "TIMED_OUT"].includes(status))
            bad("Worker engine-run status is invalid.");
        const engineVersion = run.engineVersion === undefined ? undefined : cleanText(run.engineVersion, 80);
        if (complete && (status !== "COMPLETED" || !engineVersion)) {
            bad("A completed scan requires a completed, versioned result from every requested engine.");
        }
        return {
            engineName,
            engineVersion,
            status,
            exitStatus: run.exitStatus,
            warnings: run.warnings?.map((warning) => cleanText(warning, 500)),
        };
    });
    if (complete && (seen.size !== requestedEngines.length || requestedEngines.some((name) => !seen.has(name)))) {
        bad("A completed scan must include all engines from its immutable scan configuration.");
    }
    return normalized;
}
