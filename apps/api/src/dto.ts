import {
  IsBoolean,
  IsArray,
  IsEmail,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  ArrayMaxSize,
  ArrayMinSize,
  IsUrl,
  Max,
  MaxLength,
  Min,
  MinLength,
  Matches,
} from "class-validator";

export class RegisterDto {
  @IsEmail()
  @MaxLength(320)
  email!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @IsString()
  @MinLength(12)
  @MaxLength(128)
  password!: string;
}

export class LoginDto {
  @IsEmail()
  @MaxLength(320)
  email!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(128)
  password!: string;
}

export class ResetRequestDto {
  @IsEmail()
  @MaxLength(320)
  email!: string;
}

export class ResetPasswordDto {
  @IsString()
  @MinLength(32)
  @MaxLength(128)
  token!: string;

  @IsString()
  @MinLength(12)
  @MaxLength(128)
  password!: string;
}

export class CreateWorkspaceDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @IsString()
  @MinLength(3)
  @MaxLength(63)
  @Matches(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/)
  slug!: string;
}

export class UpdateWorkspaceDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string;
}

export class InviteMemberDto {
  @IsEmail()
  @MaxLength(320)
  email!: string;

  @IsEnum(["ADMIN", "DEVELOPER", "VIEWER"])
  role!: "ADMIN" | "DEVELOPER" | "VIEWER";
}

export class AcceptInvitationDto {
  @IsString()
  @MinLength(32)
  @MaxLength(128)
  token!: string;
}

export class ChangeRoleDto {
  @IsEnum(["ADMIN", "DEVELOPER", "VIEWER"])
  role!: "ADMIN" | "DEVELOPER" | "VIEWER";
}

export class CreateApplicationDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @IsOptional()
  @IsEnum(["ANDROID"])
  platform?: "ANDROID";

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

}

export class UpdateApplicationDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

}

export class CreateVersionDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  versionName!: string;

  @IsInt()
  @Min(0)
  @Max(2147483647)
  versionCode!: number;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  releaseLabel?: string;
}

export class CreateUploadDto {
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  fileName!: string;

  @IsInt()
  @Min(1)
  @Max(104857600)
  contentLength!: number;

  @IsOptional()
  @IsEnum(["application/vnd.android.package-archive", "application/octet-stream"])
  contentType?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[a-fA-F0-9]{64}$/)
  sha256?: string;
}

export class CompleteUploadDto {
  @IsString()
  @MinLength(36)
  @MaxLength(36)
  uploadId!: string;
}

export class CreateScanDto {
  @IsString()
  @IsEnum(["STANDARD"])
  scanProfile!: "STANDARD";

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(5)
  @IsString({ each: true })
  engines?: string[];
}

export class CreateRemediationDto {
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  title!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(4000)
  description!: string;

  @IsOptional()
  @IsString()
  @MaxLength(36)
  assignedToId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  dueAt?: string;
}

export class UpdateRemediationDto {
  @IsOptional()
  @IsEnum(["OPEN", "IN_PROGRESS", "BLOCKED", "READY_FOR_VERIFICATION", "COMPLETED", "CANCELLED"])
  status?: string;

  @IsOptional()
  @IsString()
  @MaxLength(36)
  assignedToId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  dueAt?: string | null;
}

export class CommentDto {
  @IsString()
  @MinLength(1)
  @MaxLength(4000)
  body!: string;
}

export class UpdateFindingDto {
  @IsOptional()
  @IsString()
  @MaxLength(36)
  assignedToId?: string | null;

  @IsOptional()
  @IsEnum(["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"])
  severity?: string;

  @IsOptional()
  @IsEnum(["UNREVIEWED", "POTENTIAL", "OBSERVED", "CONFIRMED", "INCONCLUSIVE"])
  validationStatus?: string;

  @IsOptional()
  @IsEnum(["OPEN", "ACCEPTED_RISK", "FIXED", "FALSE_POSITIVE", "INCONCLUSIVE", "ARCHIVED"])
  status?: string;

  @IsString()
  @MinLength(3)
  @MaxLength(1000)
  reason!: string;
}

export class CreateVerificationDto {
  @IsString()
  @MaxLength(36)
  appVersionId!: string;

  @IsString()
  @MaxLength(36)
  scanId!: string;

  @IsEnum(["FIXED", "REGRESSED", "REMAINS", "INCONCLUSIVE", "UNABLE_TO_VERIFY"])
  outcome!: string;

  @IsObject()
  conditions!: Record<string, unknown>;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  reviewerNotes?: string;
}

export class CreateReportDto {
  @IsString()
  @IsEnum(["APPLICATION_SECURITY", "TECHNICAL", "EXECUTIVE"])
  type!: string;

  @IsString()
  @IsEnum(["PDF", "CSV", "XLSX"])
  format!: "PDF" | "CSV" | "XLSX";

  @IsOptional()
  @IsString()
  @MaxLength(36)
  applicationId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(36)
  scanId?: string;

  @IsOptional()
  @IsBoolean()
  includeEvidence?: boolean;

  @IsOptional()
  @IsBoolean()
  includeRemediation?: boolean;
}

export class WorkerResultDto {
  @IsString()
  @IsEnum(["COMPLETED", "FAILED", "TIMED_OUT", "CANCELLED"])
  status!: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  warnings?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(255)
  packageName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  versionName?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(2147483647)
  versionCode?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(1000)
  @IsObject({ each: true })
  findings?: Array<Record<string, unknown>>;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(5)
  @IsObject({ each: true })
  engineRuns?: WorkerEngineRunDto[];
}

export class WorkerReportDto {
  @IsString()
  @MinLength(1)
  @MaxLength(7000000)
  contentBase64!: string;
}

export class WorkerEngineRunDto {
  @IsString()
  @MaxLength(80)
  engineName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  engineVersion?: string;

  @IsString()
  @IsEnum(["COMPLETED", "PARTIAL", "FAILED", "TIMED_OUT"])
  status!: string;

  @IsOptional()
  @IsInt()
  @Min(-2147483648)
  @Max(2147483647)
  exitStatus?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  warnings?: string[];
}

export class PaginationQuery {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000000)
  page?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;
}

export class DownloadOptions {
  @IsOptional()
  @IsUrl({ require_tld: false })
  downloadUrl?: string;
}
