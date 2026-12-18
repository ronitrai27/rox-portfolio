# Ronit Rai (ROX): profile for the portfolio assistant

<!--
This file is what the chat assistant reads when a visitor asks something in depth.
Edit it freely: the assistant reads it fresh on every question, so changes apply without a rebuild in dev
(and on the next deploy in production).
Keep the "## " headings: the assistant can ask for one section by its heading.
Only write things you are happy for any visitor to read.
-->

## Snapshot

- **Name:** Ronit Rai, known online as **ROX**.
- **Role:** AI Engineer / Full-Stack AI Engineer.
- **Based in:** Punjab, India.
- **Experience:** nearly 2 years building for clients as a freelancer and as founder of his own software agency.
- **Known for:** production multi-agent systems, RAG pipelines and agent harnesses in Python and TypeScript, taken to production with evals, guardrails, tracing and cost control.
- **Founder of:** VRSA Analytics (software agency) and Catelog (marketplace for AI agents).
- **Hackathons:** captained teams to 5 consecutive wins at national and inter-college hackathons.
- **Availability:** open to selected freelance projects, mainly AI agents and multi-tenant SaaS products. For roles and anything else, reach out by email.

## Contact and links

- **Email:** ronitrai1237@gmail.com
- **GitHub:** https://github.com/ronitrai27
- **LinkedIn:** https://www.linkedin.com/in/rox-aa53a1300/
- **X / Twitter:** https://x.com/roxrai0027
- **Resume (PDF):** /Ronit_Rai_AI_Engineer.pdf on this site
- **Best way to reach him:** email, or leave a message through this chat and it goes straight to his inbox.

## Skills

- **Languages and databases:** Python, TypeScript, JavaScript, C++, Java, SQL; PostgreSQL, Redis, MongoDB, DynamoDB, Convex, Neo4j.
- **Agents and LLMs:** LangGraph, LangChain, Model Context Protocol (MCP), multi-agent systems, harness engineering, Pydantic AI, Google ADK, Vercel AI SDK, vLLM, context engineering.
- **RAG and retrieval:** Pinecone, ChromaDB, LlamaIndex / LlamaCloud, hybrid search (dense + BM25), reranking (Cohere), semantic caching, pgvector.
- **Evals and observability:** DeepEval, LangSmith, Langfuse, Logfire, NeMo Guardrails, Grafana, Prometheus.
- **ML / DL:** PyTorch, scikit-learn, Hugging Face Transformers, Unsloth (LoRA fine-tuning), vLLM serving.
- **Voice AI:** Vapi, real-time STT/TTS voice agents and proctored voice interviews.
- **Frameworks:** FastAPI, Pydantic, Node.js, Express, Hono, Next.js (App Router, streaming), React 19, TanStack.
- **Cloud and DevOps:** AWS (ECS Fargate, Lightsail, Lambda, S3, CloudWatch), GCP (Cloud Run, Vertex AI), Docker, GitHub Actions, Jenkins, Temporal.io, Inngest, Apache Airflow, RabbitMQ, k6.
- **Frontend craft:** GSAP and ScrollTrigger, Framer Motion, Tailwind CSS v4, three.js, Matter.js physics.
- **Soft skills:** leadership, client communication, requirement discovery, team mentoring.

## Experience

### Founder, VRSA Analytics Pvt Ltd (Mar 2025 – Oct 2026)
- Founded and ran the agency from the first client call to launch, earning **INR 3.5L+ in revenue** from e-commerce, inventory and chatbot projects for B2B and B2C clients (including Upharvilla.in).
- Owned requirement gathering, system design, client delivery and production deployment.
- Built hybrid RAG (Pinecone + BM25 with reranking), a Redis semantic cache, and a circuit breaker that moves traffic from OpenAI to fallback models when the primary model fails.

### Freelance Software Engineer, Think Vers Labs (Feb 2026 – May 2026)
- Cut LLM spend by about **45%** and reduced response time platform-wide with semantic caching and model routing.
- Led system design and deployment of a multi-tenant SaaS product (Bounty Monster) with role-based access control (RBAC), and owned its GitHub Actions CI/CD.

## Projects

### Catelog: MCP-native marketplace for AI agents (Sep 2026 – Dec 2026)
- Live: https://www.catelog.tech · Code: https://github.com/ronitrai27/Catelog2.0
- Lets people and coding agents find, compare, run and pay for AI agents. Creators publish through a TypeScript and Python SDK (LangGraph, OpenAI, CrewAI, Mastra) or bring no-code workflows from n8n, Dify and Langflow. Credits are held until a run succeeds, so buyers only pay for successful runs.
- Built **Chef**, an agent that turns a plain idea into a multi-agent pipeline. A guard classifier sends only complex tasks to the ReAct agent, with human approval before spending credits. **92% prompt-cache hits** cut cost per call about 5x.
- Made agent runs crash-safe with Temporal workers on AWS ECS Fargate, so failed jobs recover and resume. Added LangSmith tracing, custom evals and audit logs recording every action with its exact token count and cost.
- Built and deployed an MCP server on AWS Lightsail with CloudWatch so Claude, Codex and Hermes users can find and run Catelog's agents, skills and automations. Published packages on npm and PyPI.
- Stack: MCP, LangGraph, Temporal.io, Convex, Next.js, AWS.

### Rox: autonomous SRE agent (Nov 2026 – Dec 2026)
- Code: https://github.com/ronitrai27/agentware_agent_rox · Demo: https://www.youtube.com/watch?v=PEwitLEKqko · MIT licensed, self-hosted.
- An on-call agent that turns Sentry, Grafana, Better Stack and CI alerts into verified pull requests, using LangGraph agents (Investigator, Reproducer, Engineer, Judge), Temporal workflows and Postgres checkpointing.
- Every PR is validated by up to 12 dynamically selected security and reliability gates (Semgrep, Gitleaks, Trivy, k6), with a hash-chained audit trail and human merge approval via Slack or Telegram. No reproducing test means no PR.
- Guardrails live in code, not in the prompt: patch inspection, isolated network-less Docker sandboxes, hard cost caps and a kill switch. Fixed a CI failure end to end inside the sandbox including k6 load tests, Toxiproxy fault injection, Schemathesis API fuzzing and Trivy scans.

### WeKraft: AI project execution platform (Nov 2025 – Jul 2026)
- Live: https://www.wekraft.xyz · Code: https://github.com/Wekraft-collaboration-platform
- Bridges developers and PMs with two-way GitHub sync and third-party MCP integrations.
- **Kaya**, a multi-agent project manager connecting 20+ tools via MCP (Linear, Slack, Sentry, Datadog), with LLM routing by query complexity and semantic caching that cut inference costs by 50–60%.
- **Harry**, an autonomous code-review agent running on Inngest jobs via GitHub webhooks: 66% F1 on Code Review Bench and 90% accuracy on a DeepEval golden set.
- Launched to **Top 8 Product of the Day on Product Hunt** and **#1 on forg.to**, with 200+ sign-ups in the first month.
- Stack: LangGraph, Python, FastAPI, MCP, Ably, Inngest, TanStack, Google Cloud Run, AWS.

### Enterprise bilingual sales agent (Jun 2026 – Aug 2026)
- Code: https://github.com/ronitrai27/customer_agent_punjabi
- Python/FastAPI multi-agent runtime using LangGraph's supervisor pattern, running RAG, web search, critic and deep-memory sub-agents in parallel, with Redis checkpointing for human approval gates and Temporal.io for long-running work.
- Sub-300 ms two-tier guardrails: instant regex PII redaction (Indian PAN, credit cards, SSN) plus a model-based safety judge that blocks prompt injection, persona hijacking and jailbreaks.
- Three-state circuit breaker with automatic OpenAI to Groq failover, Logfire and Langfuse tracing, Jenkins CI/CD with DeepEval quality gates and k6 load testing.

### Clarioo: career acceleration and AI mock interviews (Sep 2025 – Dec 2025)
- Live: https://www.clarioo.live · Code: https://github.com/ronitrai27/clario-career_platform
- Recognised by Google with $5K in cloud credits; onboarded 10+ mentors and shipped real-time video calls for mentor sessions.
- Fine-tuned Qwen2.5-3B (Unsloth) and served it with vLLM for personalised career recommendations, reaching 3.2x higher throughput.
- LangGraph career agent with Neo4j graph memory for skill-gap diagnosis and dynamic roadmaps; AI-proctored voice mock interviews with Vapi.

### looma: real-time collaborative generative canvas
- Live: https://looma-sketch-collaborate-deploy.vercel.app/ · Code: https://github.com/ronitrai27/looma-sketch_collaborate_deploy
- Teams sketch together and instantly generate live, deployable web apps. Stack: Vercel AI SDK, Firecrawl, Liveblocks, tldraw, Convex.

### Aria: personal productivity operating system
- Live: https://aria-hackathon-topaz.vercel.app/ · Code: https://github.com/ronitrai27/aria-hackathon
- Connects Gmail, Slack and Discord and turns daily chaos into automated action. Stack: LangGraph, FastAPI, Composio.

### vocalx: AI voice recruitment and proctoring engine
- Live: https://www.vocalx.xyz · Code: https://github.com/ronitrai27/AI-VOICE-APP
- Automates job-description parsing, question generation and real-time proctored voice interviews with analytics. Stack: Vapi, Next.js 16, React 19.

### This portfolio
- Built with Next.js 16, React 19, GSAP, Tailwind v4 and three.js. The little 3D mascot is a hand-built, low-poly chibi of ROX that runs on low-end machines; this assistant lives inside it.

## Achievements

- 249th of 50K participants, HackerRank Online Global Hackathon (Oct 2026).
- Winner, Cognitia national hackathon at Lovely Professional University (Mar 2026).
- 2nd Prize, National Virtual Hackathon by Hack India (Jan 2026).
- Runner-up, National Google GenAI Hackathon, Bengaluru, leading a team of 3 among 2.75L+ participants (Dec 2025).
- Social Impact and Most Innovative Project Awards, LPU InnoTek 2025, 10K+ participants (Dec 2025).
- 1st Prize, Build with Gemini, Delhi University, a Google-sponsored national hackathon with 10K+ participants (Nov 2025).
- Top 10 and Social Impact Award, CT University National Hackathon, 2K+ participants (Sep 2025).
- 1st Prize, Zinnovatia 3.0, Chandigarh, 3.5K+ participants (Sep 2025).
- Finalist, Code for Bharat 2.0 at Microsoft Pune, among 12K+ participants.
- WeKraft: Top 8 Product of the Day on Product Hunt, #1 on forg.to.
- Speaker: "How to Use AI to Win Hackathons", 100+ virtual attendees. Has mentored and judged teams at hackathons.

## Education

- **B.Tech, Computer Science and Engineering**, Lovely Professional University, Punjab (Mar 2025 – Mar 2028, in progress).
- **Diploma, Computer Science and Engineering**, Lovely Professional University (Jun 2022 – Mar 2025).
- Training: Data Structures and Algorithms (LPU, 2026); Data Analytics industry training at Aadvi Business Pvt Ltd (May – Jul 2024).
- Certificates: Hands-on Bootcamp on AI (BlockseBlock and OpenxAI), Introduction to Python (Coding Ninjas, top performer), The Complete JavaScript Course (Udemy).

## How he works

- Starts with deep requirement discovery, then designs systems that stay simple on the surface even when the internals are complex.
- Obsessed with observability, fault tolerance, cost control and measurable outcomes: evals before launch, tracing in production, caching and model routing to keep token spend low.
- Ships end to end, from architecture and client calls to deployment and monitoring.
- Likes guardrails enforced in code (budgets, kill switches, sandboxes, human approval) rather than trusted to a prompt.

## Outside work

- Loves good food and trying new cuisines.
- Takes short trips to explore new cities and recharge.
- Spends hours experimenting with the newest open-source AI tools and agent frameworks, just for fun.

## FAQ for visitors

- **Is he open to work?** Yes, for selected freelance projects (AI agents, multi-tenant SaaS). For job opportunities, leave a message in this chat or email him.
- **What is his strongest area?** Taking multi-agent systems to production: LangGraph, MCP, Temporal, RAG, evals, guardrails and cost control.
- **Can I see code?** Most projects are on GitHub at https://github.com/ronitrai27.
