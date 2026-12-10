import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";

/**
 * A failure the user can act on, safe to show verbatim: the model refused, ran
 * out of room, or returned a shape we couldn't use. These messages are written
 * by us and never contain provider text.
 */
export class GenerationError extends Error {}

/**
 * The provider itself failed — auth, quota, org state, rate limit, 5xx, or the
 * network. The user gets one fixed sentence; the detail goes to the server log
 * only. Raw provider messages have leaked account state before (an
 * `organization_on_hold` body was rendered straight into the UI), so this
 * class deliberately carries no provider text at all.
 */
export class AiUnavailableError extends Error {
  constructor() {
    super(AI_UNAVAILABLE_MESSAGE);
  }
}

/** The single copy of this message for every AI feature. */
export const AI_UNAVAILABLE_MESSAGE =
  "Proposal generation is temporarily unavailable. Please try again later.";

function client(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    // A missing key is a server misconfiguration, not something a user can fix,
    // so it reads as unavailable to them and names itself in the log.
    console.error("[ai] ANTHROPIC_API_KEY is not set — add it to .env");
    throw new AiUnavailableError();
  }
  return new Anthropic();
}

/**
 * Logs everything useful about a provider failure, server-side only: status,
 * error type and code, and the request id to quote to support. Never returned
 * to the caller.
 */
function logApiFailure(context: string, error: unknown): void {
  if (error instanceof Anthropic.APIError) {
    // The SDK nests the provider's body under `.error`; pull the type and code
    // out when present without assuming a shape.
    const body = error.error as
      | { type?: string; error?: { type?: string; message?: string } }
      | undefined;

    console.error(
      `[ai] ${context} failed —`,
      JSON.stringify({
        status: error.status ?? null,
        errorType: error.type ?? body?.error?.type ?? body?.type ?? null,
        providerMessage: body?.error?.message ?? error.message ?? null,
        requestId: error.requestID ?? null,
        // The parsed fields above cover the common shape; the raw body is kept
        // so a specific code (organization_on_hold, say) isn't lost just
        // because it sits somewhere this function didn't anticipate. Error
        // bodies never echo credentials, and this never leaves the server.
        body: body ?? null,
      })
    );
    return;
  }

  console.error(
    `[ai] ${context} failed with a non-API error —`,
    error instanceof Error ? `${error.name}: ${error.message}` : String(error)
  );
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
      model: "claude-opus-5-5",
      max_tokens: maxTokens,
      thinking: { type: "adaptive" },
      system,
      messages: [{ role: "user", content: userMessage }],
      output_config: { format: zodOutputFormat(schema) },
    });
  } catch (error) {
    // Every provider-side failure lands here: 400s like organization_on_hold,
    // 401/403 auth, 429 rate limits, 5xx, and connection/timeout errors, which
    // the SDK also raises as APIError subclasses. All of them become one
    // friendly sentence, with the detail logged server-side.
    logApiFailure(subject, error);
    throw new AiUnavailableError();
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
