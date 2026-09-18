import { z } from "zod";
import { SectionSchema } from "./sections";
import { ThemeSchema } from "./theme";

export const CONTENT_SCHEMA_VERSION = 1;

function findDuplicateId(sections: { id: string }[]): string | null {
  const seen = new Set<string>();
  for (const section of sections) {
    if (seen.has(section.id)) return section.id;
    seen.add(section.id);
  }
  return null;
}

export const ProposalContentSchema = z
  .object({
    schemaVersion: z.literal(CONTENT_SCHEMA_VERSION),
    sections: z.array(SectionSchema).min(1),
  })
  .superRefine((content, ctx) => {
    const duplicate = findDuplicateId(content.sections);
    if (duplicate) {
      ctx.addIssue({
        code: "custom",
        path: ["sections"],
        message: `Duplicate section id "${duplicate}" — section ids are analytics and comment anchors, so they must be unique.`,
      });
    }
  });

export type ProposalContent = z.infer<typeof ProposalContentSchema>;

export const CreateProposalInputSchema = z.object({
  title: z.string().min(1),
  client: z
    .object({
      id: z.string().optional(),
      name: z.string().optional(),
      email: z.string().email().optional(),
      company: z.string().optional(),
      phone: z.string().optional(),
    })
    .optional(),
  theme: ThemeSchema,
  content: ProposalContentSchema,
  currency: z.string().length(3).default("USD"),
  expiresAt: z.coerce.date().optional(),
});

export type CreateProposalInput = z.input<typeof CreateProposalInputSchema>;

/**
 * Prisma Json columns come back as untyped JsonValue, so content is re-parsed on
 * every read rather than trusted because it validated once at write time.
 */
export function parseProposalContent(value: unknown): ProposalContent {
  return ProposalContentSchema.parse(value);
}

export function formatZodError(error: z.ZodError): string {
  return error.issues
    .map((issue) => {
      const path = issue.path.length ? issue.path.join(".") : "(root)";
      return `  ${path}: ${issue.message}`;
    })
    .join("\n");
}
