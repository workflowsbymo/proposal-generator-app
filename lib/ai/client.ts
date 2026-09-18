import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";

export class GenerationError extends Error {}

function client(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new GenerationError(
      "ANTHROPIC_API_KEY is not set. Add it to .env to generate proposals."
    );
  }
  return new Anthropic();
}

/** Turns SDK failures into something worth showing a non-technical user. */
function describeApiError(error: unknown): string | null {
  if (error instanceof Anthropic.AuthenticationError) {
    return "The Claude API key was rejected. Check ANTHROPIC_API_KEY in your .env.";
  }
  if (error instanceof Anthropic.RateLimitError) {
    return "Claude is rate limiting right now. Wait a moment and try again.";
  }
  if (error instanceof Anthropic.APIError) {
    const message = String(error.message ?? "");
    if (/credit balance is too low/i.test(message)) {
      return "Your Anthropic account is out of credit, so this couldn't be written. Add credits under Plans & Billing at console.anthropic.com, then try again.";
    }
    return `Claude returned an error: ${message}`;
  }
  return null;
}

/**
 * The writing constraints shared by full generation and single-section rewrites,
 * so a rewrite can't reintroduce placeholders or invented credentials that
 * generation refuses.
 */
export const PROPOSAL_WRITING_RULES = `## Rules that matter most

- Write from the actual details you are given. Name the client, their company, their industry, their specific problem. A sentence that would work for any client is a failed sentence.
- Never emit placeholders. No "[Client Name]", no "insert X here", no "TBD", no lorem ipsum. If you lack the basis for a claim, leave it out rather than inventing it.
- Never fabricate credentials: no invented case studies, metrics, client names, testimonials, team members, or certifications. Only use what you are given.
- Be concrete. "Weekly progress calls and a shared Notion board" beats "regular communication".
- Prices are integers in minor units: $4,800.00 is 480000. Never use decimals or currency symbols in price fields.
- Markdown in body fields: paragraphs, **bold**, bullet and numbered lists only. No headings — the heading field already covers that.
- Length: substantial but never padded.
- Keep the tone professional. This is a document someone signs.`;

/**
 * One structured-output call: the same model, error translation, refusal and
 * truncation handling for every AI feature in the app.
 */
export async function callStructured<T extends z.ZodType>({
  system,
  userMessage,
  schema,
  maxTokens,
  subject,
}: {
  system: string;
  userMessage: string;
  schema: T;
  maxTokens: number;
  /** Named in error messages, e.g. "proposal" or "section". */
  subject: string;
}): Promise<z.infer<T>> {
  let response;
  try {
    response = await client().messages.parse({
      model: "claude-opus-5",
      max_tokens: maxTokens,
      thinking: { type: "adaptive" },
      system,
      messages: [{ role: "user", content: userMessage }],
      output_config: { format: zodOutputFormat(schema) },
    });
  } catch (error) {
    const described = describeApiError(error);
    if (described) throw new GenerationError(described);
    throw error;
  }

  if (response.stop_reason === "refusal") {
    throw new GenerationError(
      `The model declined to write this ${subject}. Try rephrasing your instructions.`
    );
  }

  if (response.stop_reason === "max_tokens") {
    throw new GenerationError(
      `The ${subject} was cut off before it finished. Try again, or ask for something shorter.`
    );
  }

  if (!response.parsed_output) {
    throw new GenerationError(
      `The generated ${subject} didn't match the expected structure. Please try again.`
    );
  }

  return response.parsed_output;
}
