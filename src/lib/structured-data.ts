import { faqs } from "./faq";
import { projects } from "./projects";
import { PERSON, SITE_URL } from "./site";

const personId = `${SITE_URL}/#person`;
const websiteId = `${SITE_URL}/#website`;

const breadcrumb = (name: string, path: string) => ({
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
    { "@type": "ListItem", position: 2, name, item: `${SITE_URL}${path}` },
  ],
});

const graph = (...nodes: object[]) => ({
  "@context": "https://schema.org",
  "@graph": nodes,
});

export const siteGraph = graph(
  {
    "@type": "Person",
    "@id": personId,
    name: PERSON.name,
    alternateName: PERSON.nickname,
    description: PERSON.summary,
    jobTitle: PERSON.jobTitle,
    url: SITE_URL,
    image: `${SITE_URL}/rox_circle.png`,
    address: { "@type": "PostalAddress", addressCountry: "IN" },
    worksFor: { "@type": "Organization", name: "VRSA Analytics" },
    sameAs: [PERSON.github, PERSON.linkedin, PERSON.x],
    knowsAbout: [
      "Multi-agent systems",
      "LangGraph",
      "Model Context Protocol",
      "Retrieval-augmented generation",
      "Voice AI",
      "Temporal",
      "Next.js",
      "TypeScript",
      "Python",
    ],
  },
  {
    "@type": "WebSite",
    "@id": websiteId,
    name: `${PERSON.name} (${PERSON.nickname})`,
    url: SITE_URL,
    inLanguage: "en",
    publisher: { "@id": personId },
  },
);

export const aboutGraph = graph(
  {
    "@type": "ProfilePage",
    url: `${SITE_URL}/about`,
    name: `About ${PERSON.name} (${PERSON.nickname})`,
    isPartOf: { "@id": websiteId },
    mainEntity: { "@id": personId },
  },
  {
    "@type": "FAQPage",
    url: `${SITE_URL}/about#faq`,
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  },
  breadcrumb("About", "/about"),
);

export const workGraph = graph(
  {
    "@type": "CollectionPage",
    url: `${SITE_URL}/work`,
    name: `Projects by ${PERSON.name} (${PERSON.nickname})`,
    isPartOf: { "@id": websiteId },
    about: { "@id": personId },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: projects.length,
      itemListElement: projects.map((project, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "SoftwareSourceCode",
          name: project.title,
          alternativeHeadline: project.tagline,
          description: [project.description, project.details]
            .filter(Boolean)
            .join(" "),
          url: project.liveUrl ?? project.githubUrl,
          codeRepository: project.githubUrl,
          image: `${SITE_URL}${project.image}`,
          keywords: project.tech.join(", "),
          creator: { "@id": personId },
        },
      })),
    },
  },
  breadcrumb("Work", "/work"),
);

export const contactGraph = graph(
  {
    "@type": "ContactPage",
    url: `${SITE_URL}/contact`,
    name: `Contact ${PERSON.name} (${PERSON.nickname})`,
    isPartOf: { "@id": websiteId },
    about: { "@id": personId },
  },
  breadcrumb("Contact", "/contact"),
);
