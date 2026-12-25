export interface Project {
  id: string;
  title: string;
  /** One short line: what it is. */
  tagline: string;
  /** Shown on the project cards. */
  description: string;
  /** Longer factual text for the Roxy agent, llms.txt and structured data. */
  details?: string;
  /** Most important first: compact cards only show the first three. */
  tech: string[];
  image: string;
  githubUrl: string;
  liveUrl?: string;
  /** Button text for liveUrl when it is not a running app. */
  liveLabel?: string;
  /** Text in the mock browser's address bar; defaults to liveUrl. */
  displayUrl?: string;
}

/** Every project on the site, newest first. All pages read from this list. */
export const projects: Project[] = [
  {
    id: "catelog",
    title: "Catelog",
    tagline: "MCP-native marketplace for AI agents",
    description:
      "A marketplace for intelligence. Building and deploying an agent is not enough, distribution is the hard part. Catelog lets people and coding agents find, compare, run and pay for AI agents.",
    details:
      "Creators publish agents through a TypeScript and Python SDK (LangGraph, OpenAI, CrewAI, Mastra and more) or bring no-code workflows from n8n, Dify and Langflow. Buyers ask Chef, the marketplace agent, to find and compare agents, or connect Claude Code, Codex and Cursor through MCP so their own agents can hire others. Credits are held until a run succeeds, so buyers only pay for successful runs. It also lists open-source agents and agent skills. Public launch is coming soon.",
    tech: ["MCP", "LangGraph", "Temporal.io", "Convex", "Next.js"],
    image: "/catelog.webp",
    githubUrl: "https://github.com/ronitrai27/Catelog2.0",
    liveUrl: "https://www.catelog.tech",
  },
  {
    id: "rox-sre-agent",
    title: "Rox, autonomous SRE agent",
    tagline: "Self-hosted first responder that fixes production failures",
    description:
      "Wakes up when Sentry fires, uptime drops, CI fails or a pull request targets main. It reproduces the failure in a sandbox, proves a fix, opens a pull request and waits for you to approve the merge.",
    details:
      "Rox reproduces each failure in an isolated Docker sandbox, writes a fix, and proves it with deterministic gates and an independent reviewer before opening a pull request. Without a reproducing test there is no pull request. It reports to Slack or Telegram, and a human always approves the merge. Budgets, time limits and a kill switch are enforced in code rather than in a prompt, and every step goes into a hash-chained audit log. It is open source under the MIT license.",
    tech: ["LangGraph", "Temporal.io", "Docker", "MCP", "Next.js"],
    image: "/rox-agent.webp",
    githubUrl: "https://github.com/ronitrai27/agentware_agent_rox",
    liveUrl: "https://www.youtube.com/watch?v=PEwitLEKqko",
    liveLabel: "Watch Demo",
    displayUrl: "ronitrai27/agentware_agent_rox",
  },
  {
    id: "wekraft",
    title: "wekraft",
    tagline: "AI-powered project execution and management platform",
    description:
      "AI-powered project execution platform bridging Devs & PMs with bidirectional GitHub sync and third-party MCP integrations.",
    details:
      "Includes Kaya PM Agent (sprint planning and workload prediction) and Harry Dev Agent (codebase monitoring and bug detection).",
    tech: ["LangGraph", "MCP", "Ably", "Inngest", "AWS"],
    image: "/wekraft.png",
    githubUrl: "https://github.com/Wekraft-collaboration-platform",
    liveUrl: "https://www.wekraft.xyz",
  },
  {
    id: "clarioo",
    title: "clarioo",
    tagline: "Personalized career acceleration and AI mock interviews",
    description:
      "Personalized career acceleration platform for students & professionals, featuring tailored roadmaps and AI-proctored mock interviews.",
    tech: ["Next.js", "Vapi", "Supabase", "Unsloth", "React Flow"],
    image: "/clarioo.png",
    githubUrl: "https://github.com/ronitrai27/clario-career_platform",
    liveUrl: "https://www.clarioo.live",
  },
  {
    id: "looma",
    title: "looma",
    tagline: "Real-time collaborative generative canvas",
    description:
      "Real-time collaborative canvas enabling teams to sketch, design, and instantly generate live deployable web applications.",
    tech: ["Vercel AI", "Firecrawl", "Liveblocks", "tldraw", "Convex"],
    image: "/looma.png",
    githubUrl: "https://github.com/ronitrai27/looma-sketch_collaborate_deploy",
    liveUrl: "https://looma-sketch-collaborate-deploy.vercel.app/",
  },
  {
    id: "aria",
    title: "Aria",
    tagline: "Personal productivity operating system",
    description:
      "Intelligent personal productivity operating system connecting Gmail, Slack, and Discord to turn daily chaos into automated action.",
    tech: ["LangGraph", "FastAPI", "Composio"],
    image: "/aria.png",
    githubUrl: "https://github.com/ronitrai27/aria-hackathon",
    liveUrl: "https://aria-hackathon-topaz.vercel.app/",
  },
  {
    id: "enterprise-sales-agent",
    title: "Enterprise sales agent",
    tagline: "Bilingual enterprise conversational sales system",
    description:
      "Enterprise-grade bilingual sales agent architected with semantic caching, strict guardrails, background jobs, and persistent memory.",
    tech: ["LangGraph", "Hybrid RAG", "Temporal.io", "Guardrails", "Cohere"],
    image: "/pan-agent.png",
    githubUrl: "https://github.com/ronitrai27/customer_agent_punjabi",
    displayUrl: "ronitrai27/customer_agent_punjabi",
  },
  {
    id: "vocalx",
    title: "vocalx",
    tagline: "AI voice recruitment and proctoring engine",
    description:
      "Next-gen AI recruitment engine that automates JD parsing, question generation, and real-time proctored voice interviews with analytics.",
    tech: ["Vapi", "Next.js 16", "React 19"],
    image: "/vocalx.png",
    githubUrl: "https://github.com/ronitrai27/AI-VOICE-APP",
    displayUrl: "ronitrai27/AI-VOICE-APP",
  },
];

/** "01", "02", … from the position in the list. */
export const projectNumber = (index: number) =>
  String(index + 1).padStart(2, "0");
