export type ProjectId = 'bludai' | 'ag-mcp-local-llm' | 'gemini-app-mcp';

export interface AiProject {
  id: ProjectId;
  code: string;
  portalLabel: string;
  depthMeters: number;
  depthProgress: number;
  side: 'left' | 'right';
  name: string;
  category: string;
  tagline: string;
  summary: string;
  highlights: string[];
  stack: string[];
  repoUrl: string;
  architectureNotes: string[];
  featured: boolean;
}

export interface StackRow {
  label: string;
  items: string[];
}

export interface DesignReference {
  niche: string;
  source: string;
  application: string;
}

export const PROFILE = {
  fullName: 'Hansel Valent Evanthe',
  handle: 'Hansel-vlnt',
  role: 'AI Engineer',
  focus: 'Multi-agent orchestration, MCP runtimes, and local LLM tooling.',
  institution: 'Universitas Negeri Medan',
  shortInstitution: 'UNIMED',
  location: 'Medan',
  coordinates: '3.5952° N, 98.6722° E',
  publicRepos: 34,
  bio: 'I build local-first agent systems and MCP bridges that run quietly on your own hardware.',
  githubUrl: 'https://github.com/Hansel-vlnt',
  portfolioRepoUrl: 'https://github.com/Hansel-vlnt/portofolio-H',
  avatarWebp: '/images/avatar.webp',
  avatarFallback: '/images/avatar.jpg',
};

export const AI_PROJECTS: AiProject[] = [
  {
    id: 'bludai',
    code: 'EXP-01',
    portalLabel: 'Portal 01',
    depthMeters: 9.3,
    depthProgress: 0.17,
    side: 'left',
    name: 'Bludai',
    category: 'Multi-Agent Orchestration',
    tagline: 'Hierarchical LangGraph Runtime',
    summary:
      'Config-driven multi-agent workspace built on LangGraph, FastAPI, and React, routed locally through 9Router.',
    highlights: [
      'Dynamic supervisor handoffs via synthesized delegate_to_<id> tools and parallel LangGraph Send() fan-out.',
      'Fail-fast validation with Pydantic v2 schemas, privilege boundaries, and 3-color DFS DAG cycle detection.',
    ],
    stack: ['Python', 'LangGraph', 'FastAPI', '9Router', 'React', 'Pydantic v2'],
    repoUrl: 'https://github.com/Hansel-vlnt/Bludai',
    architectureNotes: [
      'Hybrid Git and UI agent bundles live under agents/<id>/config.json and prompt.md.',
      'Supervisors recurse through a unified AgentRuntime up to max_delegation_depth.',
      'Validation rejects cyclic graphs (A -> B -> A) before atomic disk writes.',
    ],
    featured: true,
  },
  {
    id: 'ag-mcp-local-llm',
    code: 'EXP-02',
    portalLabel: 'Portal 02',
    depthMeters: 21.3,
    depthProgress: 0.45,
    side: 'right',
    name: 'ag-mcp-local-llm',
    category: 'MCP · Local Inference',
    tagline: 'Local GPU Offload Bridge',
    summary:
      'MCP bridge offloading code generation, log analysis, and large file scans to a local Ollama GPU instance.',
    highlights: [
      'Connects Antigravity, Claude Desktop, and Cursor directly to localhost without burning cloud tokens.',
      'Built on MCP 2.0+ stdio transport and non-blocking async HTTP via httpx.',
    ],
    stack: ['Python', 'MCP 2.0+', 'Ollama', 'httpx', 'Local GPU'],
    repoUrl: 'https://github.com/Hansel-vlnt/ag-mcp-local-llm',
    architectureNotes: [
      'Exposes MCP stdio tools for file inspection, model status checks, and local code generation.',
      'Streams requests asynchronously to Ollama /api/generate on port 11434.',
      'Verified by isolated unit tests under tests/.',
    ],
    featured: true,
  },
  {
    id: 'gemini-app-mcp',
    code: 'EXP-03',
    portalLabel: 'Portal 03',
    depthMeters: 33.3,
    depthProgress: 0.73,
    side: 'left',
    name: 'gemini-app-mcp',
    category: 'MCP · Bidirectional Agent Bridge',
    tagline: 'Windows UIA Multi-Agent Sync',
    summary:
      'MCP server linking coding agents directly to the Windows Gemini Desktop app (Gemini.exe) via UI Automation.',
    highlights: [
      'Zero browser tabs, Chrome extensions, or external API keys required.',
      'Coordinates shared multi-agent state through handoff/ledger.json and task_*.md files.',
    ],
    stack: ['Python', 'MCP stdio', 'JSON-RPC', 'Windows UIA', 'Handoff Ledger'],
    repoUrl: 'https://github.com/Hansel-vlnt/gemini-app-mcp',
    architectureNotes: [
      'Main agent speaks JSON-RPC over MCP stdio to src/server.py.',
      'Server drives Gemini.exe bidirectionally using native Windows UI Automation.',
      'Persistent ledger.json and task markdown files keep shared context synchronized.',
    ],
    featured: true,
  },
];

export const STACK_ROWS: StackRow[] = [
  {
    label: 'Agents & Protocols',
    items: ['LangGraph', 'Model Context Protocol (MCP)', 'JSON-RPC stdio', '9Router', 'Agent Evals'],
  },
  {
    label: 'Local Runtime & Automation',
    items: ['Ollama', 'FastAPI', 'Pydantic v2', 'httpx', 'Windows UIA'],
  },
  {
    label: 'Languages & Web',
    items: ['Python', 'TypeScript', 'React', 'Astro', 'OGL / WebGL2', 'Git'],
  },
];

export const DESIGN_REFERENCES: DesignReference[] = [
  {
    niche: 'Poolcore',
    source: 'Jared Pike · POOLS',
    application: 'White ceramic arches, shallow cyan water, and quiet depth fading into darkness.',
  },
  {
    niche: 'Non-Places',
    source: 'Marc Augé · CDG T1',
    application: 'Minimalist depth telemetry, coordinates, and live local time.',
  },
  {
    niche: 'Withhold & Reveal',
    source: 'Liminal Architecture',
    application: 'No upfront resume dump; identity waits at the far end of the corridor.',
  },
];
