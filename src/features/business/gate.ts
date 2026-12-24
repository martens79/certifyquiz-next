export function businessSandboxEnabled(env: NodeJS.ProcessEnv = process.env) {
  return (
    env.BUSINESS_FRONTEND_SANDBOX === "1" &&
    env.NODE_ENV !== "production" &&
    env.VERCEL_ENV !== "production" &&
    !env.VERCEL &&
    env.RAILWAY_ENVIRONMENT_NAME !== "production"
  );
}
