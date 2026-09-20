import { Markdown } from "@/components/proposal/Markdown";
import type { TeamSection as TeamSectionData } from "@/lib/schema/sections";
import { SectionHeading, SectionShell } from "./SectionShell";

export function TeamSection({ section }: { section: TeamSectionData }) {
  return (
    <SectionShell id={section.id} type={section.type} width="wide">
      <SectionHeading>{section.heading}</SectionHeading>
      {section.intro ? <Markdown className="mb-12 max-w-[44rem]">{section.intro}</Markdown> : null}

      <div className="grid gap-x-10 gap-y-12 sm:grid-cols-2">
        {section.members.map((member) => (
          <div key={member.id} className="flex gap-5">
            {member.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={member.photoUrl}
                alt={member.name}
                className="h-16 w-16 shrink-0 rounded-full object-cover"
              />
            ) : (
              <span
                aria-hidden
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-rule-strong font-serif text-[length:var(--text-lead)] text-ink-soft"
              >
                {initials(member.name)}
              </span>
            )}
            <div className="pt-1">
              <h3 className="font-semibold leading-snug text-ink">{member.name}</h3>
              <p className="mt-0.5 text-sm font-medium text-accent">{member.role}</p>
              {member.bio ? (
                <p className="mt-2.5 text-[0.95rem] leading-relaxed text-ink-soft">{member.bio}</p>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </SectionShell>
  );
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}
