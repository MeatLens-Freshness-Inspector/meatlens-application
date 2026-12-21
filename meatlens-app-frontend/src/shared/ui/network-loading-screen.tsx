import React from "react";
import { Loader2, WifiOff, ServerCrash, ShieldCheck } from "lucide-react";
import { Button } from "@/shared/ui";

export type StartupNetworkStatus = "checking" | "ready" | "offline" | "server_unreachable";

type LoadingScreenStatus = StartupNetworkStatus | "auth_loading" | "profile_error";

interface NetworkLoadingScreenProps {
  status: LoadingScreenStatus;
  onRetry?: () => void;
}

const configByStatus: Record<LoadingScreenStatus, {
  title: string;
  message: string;
  hint?: string;
  canRetry: boolean;
  icon: "loader" | "offline" | "server" | "shield";
}> = {
  checking: {
    title: "Connecting to MeatLens",
    message: "Please wait while we check your network.",
    hint: "This usually takes a few seconds.",
    canRetry: false,
    icon: "loader",
  },
  auth_loading: {
    title: "Loading Your Account",
    message: "Please wait while we prepare your profile.",
    hint: "Do not close this page.",
    canRetry: false,
    icon: "shield",
  },
  profile_error: {
    title: "We Couldn't Load Your Onboarding Status",
    message: "Your account is signed in, but we could not confirm whether onboarding is complete.",
    hint: "Tap Try Again to reload your profile.",
    canRetry: true,
    icon: "shield",
  },
  offline: {
    title: "No Internet Connection",
    message: "Please check your Wi-Fi or mobile data, then try again.",
    hint: "Once internet returns, tap Try Again.",
    canRetry: true,
    icon: "offline",
  },
  server_unreachable: {
    title: "Server Not Responding",
    message: "We can’t reach the service right now.",
    hint: "Please wait a moment and try again.",
    canRetry: true,
    icon: "server",
  },
  ready: {
    title: "",
    message: "",
    canRetry: false,
    icon: "loader",
  },
};

export function NetworkLoadingScreen({ status, onRetry }: NetworkLoadingScreenProps) {
  const config = configByStatus[status];

  const renderIcon = () => {
    if (config.icon === "loader") {
      return <Loader2 className="h-9 w-9 animate-spin text-primary" />;
    }

    if (config.icon === "offline") {
      return <WifiOff className="h-9 w-9 text-warning" />;
    }

    if (config.icon === "server") {
      return <ServerCrash className="h-9 w-9 text-warning" />;
    }

    return <ShieldCheck className="h-9 w-9 text-primary" />;
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 text-center sm:p-8">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-secondary">
          {renderIcon()}
        </div>

        <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          {config.title}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {config.message}
        </p>
        {config.hint && (
          <p className="mt-1 text-xs text-muted-foreground">
            {config.hint}
          </p>
        )}

        <div className="mt-6 flex items-center justify-between rounded-lg border border-border bg-surface-elevated px-4 py-2.5 text-sm">
          <span className="text-muted-foreground">Status</span>
          <span className="font-medium text-foreground">
            {status === "checking"
              ? "Connecting..."
              : status === "auth_loading"
                ? "Loading..."
                : status === "profile_error"
                  ? "Profile unavailable"
                  : status === "offline"
                    ? "Offline"
                    : "Unavailable"}
          </span>
        </div>

        {config.canRetry && (
          <Button
            size="lg"
            onClick={onRetry}
            className="mt-5 w-full"
          >
            Try Again
          </Button>
        )}
      </div>
    </div>
  );
}
