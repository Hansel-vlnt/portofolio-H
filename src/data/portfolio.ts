export type LiminalMode = 'atrium' | 'poolrooms' | 'solarium';

export interface AiProject {
  id: 'bludai' | 'ag-mcp-local-llm' | 'mata-mata' | 'face-recog';
  code: string;
  name: string;
  category: string;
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

export interface LiminalRoom {
  id: LiminalMode;
  label: string;
  shortLabel: string;
  windowTitle: string;
  coordinate: string;
  caption: string;
  reference: string;
  imageSrc: string;
  imageSrcSmall: string;
  imageAlt: string;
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
  focus: 'Multi-agent systems, local inference, and biometric vision.',
  institution: 'Universitas Negeri Medan',
  shortInstitution: 'UNIMED',
  location: 'Medan',
  coordinates: '3.5952° N, 98.6722° E',
  publicRepos: 34,
  bio: 'I build local-first AI systems that run quietly on your own hardware.',
  githubUrl: 'https://github.com/Hansel-vlnt',
  portfolioRepoUrl: 'https://github.com/Hansel-vlnt/portofolio-H',
  avatarWebp: '/images/avatar.webp',
  avatarFallback: '/images/avatar.jpg',
};

export const LIMINAL_ROOMS: LiminalRoom[] = [
  {
    id: 'atrium',
    label: 'Atrium',
    shortLabel: 'Atrium',
    windowTitle: 'atrium.vista',
    coordinate: '00 / Atrium',
    caption: 'Three p.m., cached in memory. Glass, grass, still water.',
    reference: 'Salk Institute',
    imageSrc: '/images/atrium-hero.webp',
    imageSrcSmall: '/images/atrium-hero-sm.webp',
    imageAlt: 'Empty curved glass skybridge overlooking green hills with a narrow water channel along a white travertine floor',
  },
  {
    id: 'poolrooms',
    label: 'Poolrooms',
    shortLabel: 'Poolrooms',
    windowTitle: 'poolrooms.vista',
    coordinate: '01 / Poolrooms',
    caption: 'Cool tile under diffused sky. Zero latency, no footsteps.',
    reference: 'Dream Pools',
    imageSrc: '/images/poolroom-stage.webp',
    imageSrcSmall: '/images/poolroom-stage-sm.webp',
    imageAlt: 'Minimalist white-tiled indoor pool chamber with vaulted arches and pale daylight reflecting over calm cyan water',
  },
  {
    id: 'solarium',
    label: 'Solarium',
    shortLabel: 'Solarium',
    windowTitle: 'solarium.vista',
    coordinate: '02 / Solarium',
    caption: 'A buffer state before dusk commits.',
    reference: 'Kenopsia',
    imageSrc: '/images/solarium-horizon.webp',
    imageSrcSmall: '/images/solarium-horizon-sm.webp',
    imageAlt: 'Empty white glass conservatory pavilion opening onto a quiet infinity pool and sunlit green hills',
  },
];

export const AI_PROJECTS: AiProject[] = [
  {
    id: 'bludai',
    code: 'EXP-01',
    name: 'Bludai',
    category: 'Multi-Agent Orchestration',
    summary:
      'Hierarchical LangGraph workflow routed locally through 9Router.',
    highlights: [
      'Supervisor node dispatches tasks to worker agents; outputs are scored in evals.',
      'Ships with both a terminal CLI and a React web client.',
    ],
    stack: ['Python', 'LangGraph', '9Router', 'React', 'Astral uv'],
    repoUrl: 'https://github.com/Hansel-vlnt/Bludai',
    architectureNotes: [
      'Agent roles and boundaries are declared in .bludai_roles.json.',
      '9Router load-balances local inference calls across endpoints.',
      'Benchmark runs serialize evaluation metrics to eval_results.json.',
    ],
    featured: true,
  },
  {
    id: 'ag-mcp-local-llm',
    code: 'EXP-02',
    name: 'ag-mcp-local-llm',
    category: 'MCP · Local Inference',
    summary:
      'MCP server offloading heavy code analysis to local GPU inference via Ollama.',
    highlights: [
      'Plugs into Antigravity, Claude Desktop, and Cursor without leaving localhost.',
      'Built on MCP 2.0+ with async non-blocking HTTP via httpx.',
    ],
    stack: ['Python', 'MCP 2.0+', 'Ollama', 'httpx', 'Local GPU'],
    repoUrl: 'https://github.com/Hansel-vlnt/ag-mcp-local-llm',
    architectureNotes: [
      'Exposes standard MCP tools for file inspection, model health, and codegen.',
      'Streams local Ollama requests asynchronously to avoid cloud token burn.',
      'Backed by isolated unit tests under tests/.',
    ],
    featured: true,
  },
  {
    id: 'mata-mata',
    code: 'EXP-03',
    name: 'mata-mata',
    category: 'Biometric Vision',
    summary:
      'Iris recognition using ArcFace metric learning and cosine similarity.',
    highlights: [
      'Rejects unregistered irises via calibrated unknown-class thresholding.',
    ],
    stack: ['Python', 'Deep Learning', 'ArcFace', 'Metric Learning', 'Cosine Similarity'],
    repoUrl: 'https://github.com/Hansel-vlnt/mata-mata',
    architectureNotes: [
      'Normalizes cropped iris regions into fixed-dimension embeddings.',
      'ArcFace angular margin separates identity clusters on a hypersphere.',
      'Cosine similarity threshold gates out-of-distribution probes.',
    ],
    featured: false,
  },
  {
    id: 'face-recog',
    code: 'EXP-04',
    name: 'face-recog-Huggingface',
    category: 'Computer Vision',
    summary:
      'Real-time webcam face authentication backed by dense embeddings.',
    highlights: [
      'End-to-end flow from enrollment (/register) to live verification (/login).',
    ],
    stack: ['HuggingFace', 'Face Embeddings', 'Python', 'WebRTC Camera', 'HTML/JS'],
    repoUrl: 'https://github.com/Hansel-vlnt/face-recog-Huggingface',
    architectureNotes: [
      '/register extracts and persists user embedding vectors server-side.',
      '/login matches live WebRTC frames against stored vectors.',
      'Bounding-box tracking executes directly in the browser.',
    ],
    featured: false,
  },
];

export const STACK_ROWS: StackRow[] = [
  {
    label: 'Agents & Runtime',
    items: ['LangGraph', 'Model Context Protocol (MCP)', 'Ollama', '9Router', 'Agent Evals'],
  },
  {
    label: 'Vision & Learning',
    items: ['ArcFace Metric Learning', 'HuggingFace', 'Cosine Similarity', 'Biometric Verification', 'NumPy'],
  },
  {
    label: 'Languages & Tooling',
    items: ['Python', 'Astral uv', 'httpx', 'TypeScript', 'React', 'Astro', 'Git'],
  },
];

export const DESIGN_REFERENCES: DesignReference[] = [
  {
    niche: 'Poolcore',
    source: 'Jared Pike',
    application: 'White tile, diffused skylights, and calm caustics without horror.',
  },
  {
    niche: 'Helvetica Aqua',
    source: 'CARI',
    application: 'Specular glass, dew spheres, and late-2000s optical restraint.',
  },
  {
    niche: 'Non-Places',
    source: 'Marc Augé · CDG T1',
    application: 'Minimalist signage, coordinates, and live local time.',
  },
  {
    niche: 'Threshold',
    source: 'Salk Institute',
    application: 'Intentional negative space framing an open horizon.',
  },
];
