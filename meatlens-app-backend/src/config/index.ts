import dotenv from "dotenv";
import { getAllowedOrigins } from "./cors";
import { resolveSessionTiming } from "./app.config";

dotenv.config();

export class Config {
  private static instance: Config;

  readonly port: number;
  readonly supabaseUrl: string;
  readonly supabaseServiceKey: string;
  readonly auditLogKey: string;
  readonly auditLogKeyId: string;
  readonly uploadDir: string;
  readonly maxFileSize: number;
  readonly developerOptionsPassword: string;
  readonly developerOptionsTokenSecret: string;
  readonly developerOptionsTokenTtlSeconds: number;
  readonly allowedOrigins: string[];
  readonly appSessionCookieName: string;
  readonly appSessionCookieSecureConfigured: boolean;
  readonly appSessionCookieSecure: boolean;
  readonly csrfTokenSecret: string;
  readonly csrfTokenTtlSeconds: number;
  readonly sessionIdleTimeoutSeconds: number;
  readonly sessionCleanupIntervalMs: number;
  readonly transportRsaPrivateKey: string;
  readonly transportKeyId: string;
  readonly transportMaxEnvelopeBytes: number;
  readonly transportMaxPayloadBytes: number;
  readonly ec2TrainingEnabled: boolean;
  readonly ec2TrainingWorkerUrl: string;
  readonly ec2TrainingSharedSecret: string;
  readonly ec2TrainingCallbackBaseUrl: string;
  readonly ec2TrainingRegion: string;
  readonly ec2TrainingDefaultInstanceType: string;
  readonly ec2TrainingAllowedInstanceTypes: string[];
  readonly ec2TrainingRequestTimeoutMs: number;

  private constructor() {
    this.port = parseInt(process.env.PORT || "3001", 10);
    this.supabaseUrl = process.env.SUPABASE_URL || "";
    this.supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY || "";
    this.auditLogKey = process.env.AUDIT_LOG_KEY || "";
    this.auditLogKeyId = process.env.AUDIT_LOG_KEY_ID || "v1";
    this.uploadDir = process.env.UPLOAD_DIR || "./uploads";
    this.maxFileSize = 10 * 1024 * 1024; // 10MB
    this.developerOptionsPassword = process.env.DEVELOPER_OPTIONS_PASSWORD || "";
    this.developerOptionsTokenSecret = process.env.DEVELOPER_OPTIONS_TOKEN_SECRET || this.developerOptionsPassword;
    this.developerOptionsTokenTtlSeconds = Math.max(
      60,
      parseInt(process.env.DEVELOPER_OPTIONS_TOKEN_TTL_SECONDS || "21600", 10),
    );
    this.allowedOrigins = getAllowedOrigins(process.env);
    this.appSessionCookieName = process.env.APP_SESSION_COOKIE_NAME?.trim() || "meatlens_session";
    const appSessionCookieSecureOverride = parseOptionalBooleanEnv(process.env.APP_SESSION_COOKIE_SECURE);
    this.appSessionCookieSecureConfigured = appSessionCookieSecureOverride !== null;
    this.appSessionCookieSecure = appSessionCookieSecureOverride ?? (process.env.NODE_ENV === "production");
    this.csrfTokenSecret = process.env.CSRF_TOKEN_SECRET?.trim() || process.env.APP_SESSION_SECRET?.trim() || "";
    this.csrfTokenTtlSeconds = Math.max(
      60,
      parseInt(process.env.CSRF_TOKEN_TTL_SECONDS || "900", 10),
    );
    const sessionTiming = resolveSessionTiming(process.env);
    this.sessionIdleTimeoutSeconds = sessionTiming.sessionIdleTimeoutSeconds;
    this.sessionCleanupIntervalMs = sessionTiming.sessionCleanupIntervalMs;
    this.transportRsaPrivateKey = process.env.TRANSPORT_RSA_PRIVATE_KEY?.trim() || "";
    this.transportKeyId = process.env.TRANSPORT_KEY_ID?.trim() || "v1";
    this.transportMaxEnvelopeBytes = 16 * 1024 * 1024;
    this.transportMaxPayloadBytes = 12 * 1024 * 1024;
    this.ec2TrainingEnabled = parseBooleanEnv(process.env.EC2_TRAINING_ENABLED, false);
    this.ec2TrainingWorkerUrl = process.env.EC2_TRAINING_WORKER_URL?.trim().replace(/\/+$/, "") || "";
    this.ec2TrainingSharedSecret = process.env.EC2_TRAINING_SHARED_SECRET?.trim() || "";
    this.ec2TrainingCallbackBaseUrl = process.env.EC2_TRAINING_CALLBACK_BASE_URL?.trim().replace(/\/+$/, "") || "";
    this.ec2TrainingRegion = process.env.EC2_TRAINING_REGION?.trim() || "ap-southeast-1";
    this.ec2TrainingDefaultInstanceType = process.env.EC2_TRAINING_DEFAULT_INSTANCE_TYPE?.trim() || "g4dn.xlarge";
    const configuredInstanceTypes = (process.env.EC2_TRAINING_ALLOWED_INSTANCE_TYPES ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    this.ec2TrainingAllowedInstanceTypes = configuredInstanceTypes.length > 0
      ? configuredInstanceTypes
      : ["g4dn.xlarge", "g4dn.2xlarge", "g5.xlarge", "c6i.2xlarge", "t3.large"];
    this.ec2TrainingRequestTimeoutMs = Math.max(
      1_000,
      parseInt(process.env.EC2_TRAINING_REQUEST_TIMEOUT_MS || "15000", 10) || 15_000,
    );
  }

  static getInstance(): Config {
    if (!Config.instance) {
      Config.instance = new Config();
    }
    return Config.instance;
  }
}

function parseBooleanEnv(value: string | undefined, fallback: boolean): boolean {
  const parsed = parseOptionalBooleanEnv(value);
  return parsed ?? fallback;
}

function parseOptionalBooleanEnv(value: string | undefined): boolean | null {
  const normalized = value?.trim().toLowerCase();
  if (!normalized) {
    return null;
  }

  if (normalized === "true") {
    return true;
  }

  if (normalized === "false") {
    return false;
  }

  return null;
}
