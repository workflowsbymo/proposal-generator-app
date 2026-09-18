import { prisma } from "./db";
import { CreateProposalInputSchema, type CreateProposalInput } from "./schema/proposal-content";
import { generateSlug } from "./slug";

export type CreatedProposal = {
  id: string;
  slug: string;
  title: string;
  dashboardUrl: string;
  publicUrl: string;
};

function baseUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

async function resolveClientId(
  input: NonNullable<CreateProposalInput["client"]> | undefined
): Promise<string | null> {
  if (!input) return null;

  if (input.id) {
    const existing = await prisma.client.findUnique({ where: { id: input.id } });
    if (!existing) {
      throw new Error(`No client found with id "${input.id}"`);
    }
    return existing.id;
  }

  if (input.email) {
    const existing = await prisma.client.findFirst({ where: { email: input.email } });
    if (existing) {
      return existing.id;
    }
  }

  if (!input.name && !input.email) return null;

  const created = await prisma.client.create({
    data: {
      name: input.name ?? input.email ?? "Unnamed client",
      email: input.email,
      company: input.company,
      phone: input.phone,
    },
  });
  return created.id;
}

export async function createProposal(
  rawInput: unknown,
  versionLabel = "Created"
): Promise<CreatedProposal> {
  const input = CreateProposalInputSchema.parse(rawInput);
  const clientId = await resolveClientId(input.client);

  const proposal = await prisma.proposal.create({
    data: {
      slug: generateSlug(input.title),
      title: input.title,
      clientId,
      status: "DRAFT",
      content: input.content,
      theme: input.theme,
      currency: input.currency,
      expiresAt: input.expiresAt,
      // Every proposal starts with a version 1 snapshot, so edits always have
      // something to diff against and roll back to.
      versions: {
        create: {
          version: 1,
          title: input.title,
          content: input.content,
          theme: input.theme,
          label: versionLabel,
        },
      },
    },
  });

  return {
    id: proposal.id,
    slug: proposal.slug,
    title: proposal.title,
    dashboardUrl: `${baseUrl()}/dashboard/proposals/${proposal.id}`,
    publicUrl: `${baseUrl()}/p/${proposal.slug}`,
  };
}
