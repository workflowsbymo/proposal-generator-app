import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * Raw HTML is deliberately not enabled — proposal bodies render as markdown
 * only, so generated content can never inject markup into the page.
 */
export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={`prose-proposal ${className ?? ""}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
    </div>
  );
}
