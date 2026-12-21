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
  focus: 'Multi-Agent Systems, Local LLM & Computer Vision',
  institution: 'Universitas Negeri Medan (UNIMED)',
  location: 'Medan, Indonesia',
  coordinates: '3.5952° N, 98.6722° E',
  bio: 'Membangun orkestrasi agen otonom, jembatan protokol inferensi GPU lokal, dan sistem pengenalan biometrik berbasis deep learning.',
  githubUrl: 'https://github.com/Hansel-vlnt',
  portfolioRepoUrl: 'https://github.com/Hansel-vlnt/portofolio-H',
  avatarUrl: 'https://avatars.githubusercontent.com/u/178561939?v=4',
};

export const LIMINAL_ROOMS: LiminalRoom[] = [
  {
    id: 'atrium',
    label: 'Atrium 15:00',
    shortLabel: 'Atrium',
    windowTitle: 'atrium-1500.vista',
    coordinate: 'SECTOR 00 · SKYBRIDGE',
    caption: 'Lorong kaca lengkung dan kanal air tenang menuju cakrawala padang hijau pada cahaya siang abadi 15:00.',
    reference: 'Frutiger Aero × Salk Institute Water Channel',
    imageSrc: '/images/atrium-hero.jpg',
    imageAlt: 'Jembatan kaca lengkung kosong yang menghadap perbukitan hijau dengan kanal air di tengah lantai travertine putih',
  },
  {
    id: 'poolrooms',
    label: 'Poolrooms',
    shortLabel: 'Poolrooms',
    windowTitle: 'poolrooms-aqua.vista',
    coordinate: 'SECTOR 01 · NATATORIUM',
    caption: 'Ruang kolam keramik putih berarkade di bawah skylight difus dengan pantulan kaustik air cyan yang hening.',
    reference: 'Helvetica Aqua Aero × Dream Pools',
    imageSrc: '/images/poolroom-stage.jpg',
    imageAlt: 'Interior kolam renang minimalis berkeramik putih bersih dengan lengkungan arsitektur dan cahaya siang di atas air biru pucat',
  },
  {
    id: 'solarium',
    label: 'Solarium',
    shortLabel: 'Solarium',
    windowTitle: 'solarium-horizon.vista',
    coordinate: 'SECTOR 02 · CONSERVATORY',
    caption: 'Paviliun kaca konservatori yang terbuka ke kolam refleksi tanpa tepi pada peralihan cahaya sore hangat.',
    reference: 'Kenopsia × Frutiger Eco Horizon',
    imageSrc: '/images/solarium-horizon.jpg',
    imageAlt: 'Paviliun kaca putih minimalis kosong menghadap kolam refleksi tenang dan perbukitan hijau di bawah langit sore lembut',
  },
];

export const AI_PROJECTS: AiProject[] = [
  {
    id: 'bludai',
    code: 'EXP-01',
    name: 'Bludai',
    category: 'Multi-Agent Orchestration',
    summary:
      'Sistem alur kerja multi-agen hirarkis berbasis LangGraph yang terhubung secara lokal melalui gateway 9Router.',
    highlights: [
      'Orkestrasi peran supervisor ke agen pekerja dengan evaluasi terukur pada modul evals.',
      'Tersedia dalam antarmuka Terminal CLI maupun Web UI berbasis React.',
    ],
    stack: ['Python', 'LangGraph', '9Router', 'React', 'Astral uv'],
    repoUrl: 'https://github.com/Hansel-vlnt/Bludai',
    architectureNotes: [
      'Supervisor memecah instruksi pengguna berdasarkan definisi peran di .bludai_roles.json.',
      '9Router menyalurkan trafik inferensi lokal antar agen tanpa bergantung pada satu endpoint tunggal.',
      'Rangkaian pengujian otomatis mencatat skor keluaran agen ke eval_results.json.',
    ],
    featured: true,
  },
  {
    id: 'ag-mcp-local-llm',
    code: 'EXP-02',
    name: 'ag-mcp-local-llm',
    category: 'LLM Infrastructure & MCP',
    summary:
      'Jembatan Model Context Protocol (MCP) untuk memindahkan beban analisis kode dan pemindaian file besar ke GPU lokal via Ollama.',
    highlights: [
      'Terhubung langsung ke Antigravity, Claude Desktop, dan Cursor tanpa mengirim kode keluar mesin.',
      'Dibangun di atas standar MCP 2.0+ dan klien asinkron httpx.',
    ],
    stack: ['Python', 'MCP 2.0+', 'Ollama', 'httpx', 'Local GPU'],
    repoUrl: 'https://github.com/Hansel-vlnt/ag-mcp-local-llm',
    architectureNotes: [
      'Mengekspos tool standar MCP untuk analisis berkas lokal, pemeriksaan status model, dan pembuatan kode.',
      'Komunikasi HTTP non-blocking ke instance Ollama lokal untuk memangkas pemakaian kuota cloud.',
      'Dilengkapi unit test terisolasi pada direktori tests.',
    ],
    featured: true,
  },
  {
    id: 'mata-mata',
    code: 'EXP-03',
    name: 'mata-mata',
    category: 'Biometric Deep Learning',
    summary:
      'Sistem pengenalan biometrik iris mata menggunakan ArcFace Metric Learning dan jarak sudut Cosine Similarity.',
    highlights: [
      'Dilengkapi mekanisme Unknown Rejection untuk menolak citra mata yang belum terdaftar.',
    ],
    stack: ['Python', 'Deep Learning', 'ArcFace', 'Metric Learning', 'Cosine Similarity'],
    repoUrl: 'https://github.com/Hansel-vlnt/mata-mata',
    architectureNotes: [
      'Normalisasi area iris mata sebelum ekstraksi vektor fitur berdimensi tetap.',
      'Penalti sudut ArcFace mempertegas batas pemisah antar identitas terdaftar di ruang hipersfer.',
      'Ambang batas Cosine Similarity menyaring percobaan akses dari citra orang asing.',
    ],
    featured: false,
  },
  {
    id: 'face-recog',
    code: 'EXP-04',
    name: 'face-recog-Huggingface',
    category: 'Computer Vision',
    summary:
      'Autentikasi biometrik wajah waktu nyata yang mencakup pendaftaran vektor embedding, verifikasi login, dan pelacakan kamera.',
    highlights: [
      'Pipa utuh dari ekstraksi embedding wajah (/register) hingga pencocokan kamera langsung (/login).',
    ],
    stack: ['HuggingFace', 'Face Embeddings', 'Python', 'WebRTC Camera', 'HTML/JS'],
    repoUrl: 'https://github.com/Hansel-vlnt/face-recog-Huggingface',
    architectureNotes: [
      'Rute /register mengekstrak dan menyimpan representasi vektor wajah pengguna di server.',
      'Rute /login membandingkan tangkapan kamera langsung terhadap basis data embedding.',
      'Pemindaian dan pelacakan posisi wajah berjalan langsung pada antarmuka peramban.',
    ],
    featured: false,
  },
];

export const STACK_ROWS: StackRow[] = [
  {
    label: 'Agents & LLM Runtime',
    items: ['LangGraph', 'Model Context Protocol (MCP)', 'Ollama', '9Router', 'Agent Evals'],
  },
  {
    label: 'Vision & Deep Learning',
    items: ['ArcFace Metric Learning', 'HuggingFace', 'Cosine Similarity', 'Biometric Verification', 'NumPy'],
  },
  {
    label: 'Languages & Tooling',
    items: ['Python', 'Astral uv', 'httpx', 'TypeScript', 'React', 'Astro', 'Git'],
  },
];

export const DESIGN_REFERENCES: DesignReference[] = [
  {
    niche: 'Poolcore & Dream Pools',
    source: 'Jared Pike · Indoor Natatorium',
    application: 'Palet keramik putih-cyan, lengkungan skylight difus, dan lapisan kaustik air hening tanpa unsur horor.',
  },
  {
    niche: 'Helvetica Aqua Aero',
    source: 'CARI · Frutiger Aero Subgenre',
    application: 'Kaca akrilik optik, gelembung embun tipis, dan refleksi specular split-horizon pada setiap tombol gel.',
  },
  {
    niche: 'Non-Places & Signage',
    source: 'Marc Augé · CDG Terminal 1 (Adrian Frutiger)',
    application: 'Penanda ambang monospace 00-03 dan jam lokal WIB yang terinspirasi tata ruang terminal transit.',
  },
  {
    niche: 'Intentional Threshold Void',
    source: 'Salk Institute (Louis Kahn) · Dreamcore Archive',
    application: 'Kanal air menuju cakrawala terbuka dan pengalih suasana ruang Atrium 15:00, Poolrooms, serta Solarium.',
  },
];
