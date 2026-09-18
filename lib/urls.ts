export function appBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export function publicProposalUrl(slug: string): string {
  return `${appBaseUrl()}/p/${slug}`;
}
