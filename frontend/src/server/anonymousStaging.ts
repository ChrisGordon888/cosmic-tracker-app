// Server-only, opt-in launcher mode. Never inferred from missing OAuth keys.
export function anonymousStaging(env: Record<string, string | undefined>): boolean {
  if (env.COSMIC_STAGING_ANONYMOUS !== '1') return false;
  if (env.COSMIC_LOCAL_STAGING !== '1' || env.NODE_ENV !== 'development' ||
      env.NEXTAUTH_URL !== 'http://localhost:3001' || env.PORT !== '3001' ||
      env.NEXT_PUBLIC_GRAPHQL_URL !== 'http://localhost:4001/graphql' ||
      !env.NEXTAUTH_SECRET || env.NEXTAUTH_SECRET.length < 32) {
    throw new Error('Anonymous staging authentication requires the validated local launcher.');
  }
  return true;
}
