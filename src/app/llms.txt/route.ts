import { faqs } from "@/lib/faq";
import { projects } from "@/lib/projects";
import { PERSON, SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

/** Plain-text summary of the site for AI assistants (llmstxt.org). */
export function GET() {
  const body = `# ${PERSON.name} (${PERSON.nickname})

> ${PERSON.summary}

## Pages

- [Home](${SITE_URL}): introduction and featured projects
- [Work](${SITE_URL}/work): all projects with links to demos and source code
- [About](${SITE_URL}/about): background, process, tech stack and FAQ
- [Contact](${SITE_URL}/contact): contact form
- [Resume](${SITE_URL}/Ronit_Rai_AI_Engineer.pdf): PDF

## Projects

${projects
  .map((project) =>
    [
      `### ${project.title}`,
      "",
      `${project.tagline}. ${project.description}${project.details ? ` ${project.details}` : ""}`,
      "",
      `- Tech: ${project.tech.join(", ")}`,
      ...(project.liveUrl
        ? [`- ${project.liveLabel ?? "Live"}: ${project.liveUrl}`]
        : []),
      `- Source: ${project.githubUrl}`,
    ].join("\n"),
  )
  .join("\n\n")}

## FAQ

${faqs.map((faq) => `### ${faq.question}\n\n${faq.answer}`).join("\n\n")}

## Profiles

- GitHub: ${PERSON.github}
- LinkedIn: ${PERSON.linkedin}
- X: ${PERSON.x}
`;
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
