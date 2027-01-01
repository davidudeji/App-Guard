"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DownloadOptions = exports.PaginationQuery = exports.WorkerEngineRunDto = exports.WorkerReportDto = exports.WorkerResultDto = exports.CreateReportDto = exports.CreateVerificationDto = exports.UpdateFindingDto = exports.CommentDto = exports.UpdateRemediationDto = exports.CreateRemediationDto = exports.CreateScanDto = exports.CompleteUploadDto = exports.CreateUploadDto = exports.CreateVersionDto = exports.UpdateApplicationDto = exports.CreateApplicationDto = exports.ChangeRoleDto = exports.AcceptInvitationDto = exports.InviteMemberDto = exports.UpdateWorkspaceDto = exports.CreateWorkspaceDto = exports.ResetPasswordDto = exports.ResetRequestDto = exports.LoginDto = exports.RegisterDto = void 0;
const class_validator_1 = require("class-validator");
class RegisterDto {
    email;
    name;
    password;
}
exports.RegisterDto = RegisterDto;
__decorate([
    (0, class_validator_1.IsEmail)(),
    (0, class_validator_1.MaxLength)(320),
    __metadata("design:type", String)
], RegisterDto.prototype, "email", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(2),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], RegisterDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(12),
    (0, class_validator_1.MaxLength)(128),
    __metadata("design:type", String)
], RegisterDto.prototype, "password", void 0);
class LoginDto {
    email;
    password;
}
exports.LoginDto = LoginDto;
__decorate([
    (0, class_validator_1.IsEmail)(),
    (0, class_validator_1.MaxLength)(320),
    __metadata("design:type", String)
], LoginDto.prototype, "email", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(1),
    (0, class_validator_1.MaxLength)(128),
    __metadata("design:type", String)
], LoginDto.prototype, "password", void 0);
class ResetRequestDto {
    email;
}
exports.ResetRequestDto = ResetRequestDto;
__decorate([
    (0, class_validator_1.IsEmail)(),
    (0, class_validator_1.MaxLength)(320),
    __metadata("design:type", String)
], ResetRequestDto.prototype, "email", void 0);
class ResetPasswordDto {
    token;
    password;
}
exports.ResetPasswordDto = ResetPasswordDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(32),
    (0, class_validator_1.MaxLength)(128),
    __metadata("design:type", String)
], ResetPasswordDto.prototype, "token", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(12),
    (0, class_validator_1.MaxLength)(128),
    __metadata("design:type", String)
], ResetPasswordDto.prototype, "password", void 0);
class CreateWorkspaceDto {
    name;
    slug;
}
exports.CreateWorkspaceDto = CreateWorkspaceDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(2),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CreateWorkspaceDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(3),
    (0, class_validator_1.MaxLength)(63),
    (0, class_validator_1.Matches)(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/),
    __metadata("design:type", String)
], CreateWorkspaceDto.prototype, "slug", void 0);
class UpdateWorkspaceDto {
    name;
}
exports.UpdateWorkspaceDto = UpdateWorkspaceDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(2),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], UpdateWorkspaceDto.prototype, "name", void 0);
class InviteMemberDto {
    email;
    role;
}
exports.InviteMemberDto = InviteMemberDto;
__decorate([
    (0, class_validator_1.IsEmail)(),
    (0, class_validator_1.MaxLength)(320),
    __metadata("design:type", String)
], InviteMemberDto.prototype, "email", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(["ADMIN", "DEVELOPER", "VIEWER"]),
    __metadata("design:type", String)
], InviteMemberDto.prototype, "role", void 0);
class AcceptInvitationDto {
    token;
}
exports.AcceptInvitationDto = AcceptInvitationDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(32),
    (0, class_validator_1.MaxLength)(128),
    __metadata("design:type", String)
], AcceptInvitationDto.prototype, "token", void 0);
class ChangeRoleDto {
    role;
}
exports.ChangeRoleDto = ChangeRoleDto;
__decorate([
    (0, class_validator_1.IsEnum)(["ADMIN", "DEVELOPER", "VIEWER"]),
    __metadata("design:type", String)
], ChangeRoleDto.prototype, "role", void 0);
class CreateApplicationDto {
    name;
    platform;
    description;
}
exports.CreateApplicationDto = CreateApplicationDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(2),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CreateApplicationDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(["ANDROID"]),
    __metadata("design:type", String)
], CreateApplicationDto.prototype, "platform", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(2000),
    __metadata("design:type", String)
], CreateApplicationDto.prototype, "description", void 0);
class UpdateApplicationDto {
    name;
    description;
}
exports.UpdateApplicationDto = UpdateApplicationDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(2),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], UpdateApplicationDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(2000),
    __metadata("design:type", String)
], UpdateApplicationDto.prototype, "description", void 0);
class CreateVersionDto {
    versionName;
    versionCode;
    releaseLabel;
}
exports.CreateVersionDto = CreateVersionDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(1),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], CreateVersionDto.prototype, "versionName", void 0);
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(2147483647),
    __metadata("design:type", Number)
], CreateVersionDto.prototype, "versionCode", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CreateVersionDto.prototype, "releaseLabel", void 0);
class CreateUploadDto {
    fileName;
    contentLength;
    contentType;
    sha256;
}
exports.CreateUploadDto = CreateUploadDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(1),
    (0, class_validator_1.MaxLength)(255),
    __metadata("design:type", String)
], CreateUploadDto.prototype, "fileName", void 0);
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(104857600),
    __metadata("design:type", Number)
], CreateUploadDto.prototype, "contentLength", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(["application/vnd.android.package-archive", "application/octet-stream"]),
    __metadata("design:type", String)
], CreateUploadDto.prototype, "contentType", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^[a-fA-F0-9]{64}$/),
    __metadata("design:type", String)
], CreateUploadDto.prototype, "sha256", void 0);
class CompleteUploadDto {
    uploadId;
}
exports.CompleteUploadDto = CompleteUploadDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(36),
    (0, class_validator_1.MaxLength)(36),
    __metadata("design:type", String)
], CompleteUploadDto.prototype, "uploadId", void 0);
class CreateScanDto {
    scanProfile;
    engines;
}
exports.CreateScanDto = CreateScanDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsEnum)(["STANDARD"]),
    __metadata("design:type", String)
], CreateScanDto.prototype, "scanProfile", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.ArrayMaxSize)(5),
    (0, class_validator_1.IsString)({ each: true }),
    __metadata("design:type", Array)
], CreateScanDto.prototype, "engines", void 0);
class CreateRemediationDto {
    title;
    description;
    assignedToId;
    dueAt;
}
exports.CreateRemediationDto = CreateRemediationDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(2),
    (0, class_validator_1.MaxLength)(255),
    __metadata("design:type", String)
], CreateRemediationDto.prototype, "title", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(1),
    (0, class_validator_1.MaxLength)(4000),
    __metadata("design:type", String)
], CreateRemediationDto.prototype, "description", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(36),
    __metadata("design:type", String)
], CreateRemediationDto.prototype, "assignedToId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(40),
    __metadata("design:type", String)
], CreateRemediationDto.prototype, "dueAt", void 0);
class UpdateRemediationDto {
    status;
    assignedToId;
    dueAt;
}
exports.UpdateRemediationDto = UpdateRemediationDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(["OPEN", "IN_PROGRESS", "BLOCKED", "READY_FOR_VERIFICATION", "COMPLETED", "CANCELLED"]),
    __metadata("design:type", String)
], UpdateRemediationDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(36),
    __metadata("design:type", Object)
], UpdateRemediationDto.prototype, "assignedToId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(40),
    __metadata("design:type", Object)
], UpdateRemediationDto.prototype, "dueAt", void 0);
class CommentDto {
    body;
}
exports.CommentDto = CommentDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(1),
    (0, class_validator_1.MaxLength)(4000),
    __metadata("design:type", String)
], CommentDto.prototype, "body", void 0);
class UpdateFindingDto {
    assignedToId;
    severity;
    validationStatus;
    status;
    reason;
}
exports.UpdateFindingDto = UpdateFindingDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(36),
    __metadata("design:type", Object)
], UpdateFindingDto.prototype, "assignedToId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"]),
    __metadata("design:type", String)
], UpdateFindingDto.prototype, "severity", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(["UNREVIEWED", "POTENTIAL", "OBSERVED", "CONFIRMED", "INCONCLUSIVE"]),
    __metadata("design:type", String)
], UpdateFindingDto.prototype, "validationStatus", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(["OPEN", "ACCEPTED_RISK", "FIXED", "FALSE_POSITIVE", "INCONCLUSIVE", "ARCHIVED"]),
    __metadata("design:type", String)
], UpdateFindingDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(3),
    (0, class_validator_1.MaxLength)(1000),
    __metadata("design:type", String)
], UpdateFindingDto.prototype, "reason", void 0);
class CreateVerificationDto {
    appVersionId;
    scanId;
    outcome;
    conditions;
    reviewerNotes;
}
exports.CreateVerificationDto = CreateVerificationDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(36),
    __metadata("design:type", String)
], CreateVerificationDto.prototype, "appVersionId", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(36),
    __metadata("design:type", String)
], CreateVerificationDto.prototype, "scanId", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(["FIXED", "REGRESSED", "REMAINS", "INCONCLUSIVE", "UNABLE_TO_VERIFY"]),
    __metadata("design:type", String)
], CreateVerificationDto.prototype, "outcome", void 0);
__decorate([
    (0, class_validator_1.IsObject)(),
    __metadata("design:type", Object)
], CreateVerificationDto.prototype, "conditions", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(2000),
    __metadata("design:type", String)
], CreateVerificationDto.prototype, "reviewerNotes", void 0);
class CreateReportDto {
    type;
    format;
    applicationId;
    scanId;
    includeEvidence;
    includeRemediation;
}
exports.CreateReportDto = CreateReportDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsEnum)(["APPLICATION_SECURITY", "TECHNICAL", "EXECUTIVE"]),
    __metadata("design:type", String)
], CreateReportDto.prototype, "type", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsEnum)(["PDF", "CSV", "XLSX"]),
    __metadata("design:type", String)
], CreateReportDto.prototype, "format", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(36),
    __metadata("design:type", String)
], CreateReportDto.prototype, "applicationId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(36),
    __metadata("design:type", String)
], CreateReportDto.prototype, "scanId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], CreateReportDto.prototype, "includeEvidence", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], CreateReportDto.prototype, "includeRemediation", void 0);
class WorkerResultDto {
    status;
    warnings;
    packageName;
    versionName;
    versionCode;
    findings;
    engineRuns;
}
exports.WorkerResultDto = WorkerResultDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsEnum)(["COMPLETED", "FAILED", "TIMED_OUT", "CANCELLED"]),
    __metadata("design:type", String)
], WorkerResultDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(100),
    (0, class_validator_1.IsString)({ each: true }),
    __metadata("design:type", Array)
], WorkerResultDto.prototype, "warnings", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(255),
    __metadata("design:type", String)
], WorkerResultDto.prototype, "packageName", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], WorkerResultDto.prototype, "versionName", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(2147483647),
    __metadata("design:type", Number)
], WorkerResultDto.prototype, "versionCode", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(1000),
    (0, class_validator_1.IsObject)({ each: true }),
    __metadata("design:type", Array)
], WorkerResultDto.prototype, "findings", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(5),
    (0, class_validator_1.IsObject)({ each: true }),
    __metadata("design:type", Array)
], WorkerResultDto.prototype, "engineRuns", void 0);
class WorkerReportDto {
    contentBase64;
}
exports.WorkerReportDto = WorkerReportDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(1),
    (0, class_validator_1.MaxLength)(7000000),
    __metadata("design:type", String)
], WorkerReportDto.prototype, "contentBase64", void 0);
class WorkerEngineRunDto {
    engineName;
    engineVersion;
    status;
    exitStatus;
    warnings;
}
exports.WorkerEngineRunDto = WorkerEngineRunDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(80),
    __metadata("design:type", String)
], WorkerEngineRunDto.prototype, "engineName", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(80),
    __metadata("design:type", String)
], WorkerEngineRunDto.prototype, "engineVersion", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsEnum)(["COMPLETED", "PARTIAL", "FAILED", "TIMED_OUT"]),
    __metadata("design:type", String)
], WorkerEngineRunDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(-2147483648),
    (0, class_validator_1.Max)(2147483647),
    __metadata("design:type", Number)
], WorkerEngineRunDto.prototype, "exitStatus", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(50),
    (0, class_validator_1.IsString)({ each: true }),
    __metadata("design:type", Array)
], WorkerEngineRunDto.prototype, "warnings", void 0);
class PaginationQuery {
    page;
    pageSize;
}
exports.PaginationQuery = PaginationQuery;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(1000000),
    __metadata("design:type", Number)
], PaginationQuery.prototype, "page", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(100),
    __metadata("design:type", Number)
], PaginationQuery.prototype, "pageSize", void 0);
class DownloadOptions {
    downloadUrl;
}
exports.DownloadOptions = DownloadOptions;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUrl)({ require_tld: false }),
    __metadata("design:type", String)
], DownloadOptions.prototype, "downloadUrl", void 0);
