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
  focus: 'Agen AI, LLM lokal, dan visi komputer.',
  institution: 'Universitas Negeri Medan',
  shortInstitution: 'UNIMED',
  location: 'Medan',
  coordinates: '3.5952° N, 98.6722° E',
  bio: 'Saya merancang alat AI yang bekerja tenang di mesin sendiri.',
  githubUrl: 'https://github.com/Hansel-vlnt',
  portfolioRepoUrl: 'https://github.com/Hansel-vlnt/portofolio-H',
  avatarUrl: 'https://avatars.githubusercontent.com/u/178561939?v=4',
};

export const LIMINAL_ROOMS: LiminalRoom[] = [
  {
    id: 'atrium',
    label: 'Atrium',
    shortLabel: 'Atrium',
    windowTitle: 'atrium.vista',
    coordinate: '00 / Atrium',
    caption: 'Pukul tiga yang tidak pernah selesai. Kaca, rumput, dan air diam.',
    reference: 'Salk Institute',
    imageSrc: '/images/atrium-hero.jpg',
    imageAlt: 'Jembatan kaca lengkung kosong yang menghadap perbukitan hijau dengan kanal air di tengah lantai travertine putih',
  },
  {
    id: 'poolrooms',
    label: 'Poolrooms',
    shortLabel: 'Poolrooms',
    windowTitle: 'poolrooms.vista',
    coordinate: '01 / Poolrooms',
    caption: 'Ubin dingin di bawah langit difus. Hening tanpa tergesa.',
    reference: 'Dream Pools',
    imageSrc: '/images/poolroom-stage.jpg',
    imageAlt: 'Interior kolam renang minimalis berkeramik putih bersih dengan lengkungan arsitektur dan cahaya siang di atas air biru pucat',
  },
  {
    id: 'solarium',
    label: 'Solarium',
    shortLabel: 'Solarium',
    windowTitle: 'solarium.vista',
    coordinate: '02 / Solarium',
    caption: 'Ruang singgah sebelum sore berubah warna.',
    reference: 'Kenopsia',
    imageSrc: '/images/solarium-horizon.jpg',
    imageAlt: 'Paviliun kaca putih minimalis kosong menghadap kolam refleksi tenang dan perbukitan hijau di bawah langit sore lembut',
  },
];

export const AI_PROJECTS: AiProject[] = [
  {
    id: 'bludai',
    code: 'EXP-01',
    name: 'Bludai',
    category: 'Multi-Agent',
    summary:
      'Alur kerja banyak agen berbasis LangGraph yang terhubung lewat 9Router.',
    highlights: [
      'Satu supervisor membagi tugas ke agen pekerja, hasilnya dicatat modul evals.',
      'Bisa dijalankan lewat terminal CLI atau antarmuka web React.',
    ],
    stack: ['Python', 'LangGraph', '9Router', 'React', 'Astral uv'],
    repoUrl: 'https://github.com/Hansel-vlnt/Bludai',
    architectureNotes: [
      'Peran tiap agen diatur di .bludai_roles.json.',
      '9Router membagi trafik inferensi lokal agar tidak bertumpu pada satu endpoint.',
      'Skor evaluasi tersimpan otomatis di eval_results.json.',
    ],
    featured: true,
  },
  {
    id: 'ag-mcp-local-llm',
    code: 'EXP-02',
    name: 'ag-mcp-local-llm',
    category: 'Local LLM · MCP',
    summary:
      'Jembatan MCP agar analisis kode berat bisa pindah ke GPU lokal lewat Ollama.',
    highlights: [
      'Terhubung ke Antigravity, Claude Desktop, dan Cursor tanpa mengirim kode keluar.',
      'Memakai standar MCP 2.0+ dan klien asinkron httpx.',
    ],
    stack: ['Python', 'MCP 2.0+', 'Ollama', 'httpx', 'Local GPU'],
    repoUrl: 'https://github.com/Hansel-vlnt/ag-mcp-local-llm',
    architectureNotes: [
      'Menyediakan tool standar MCP untuk baca berkas, cek model, dan bantu menulis kode.',
      'Koneksi HTTP non-blocking ke Ollama menghemat kuota cloud.',
      'Dilengkapi unit test terpisah di folder tests.',
    ],
    featured: true,
  },
  {
    id: 'mata-mata',
    code: 'EXP-03',
    name: 'mata-mata',
    category: 'Iris Recognition',
    summary:
      'Pengenalan iris mata dengan ArcFace dan jarak sudut Cosine Similarity.',
    highlights: [
      'Menolak mata yang belum terdaftar lewat ambang batas Unknown Rejection.',
    ],
    stack: ['Python', 'Deep Learning', 'ArcFace', 'Metric Learning', 'Cosine Similarity'],
    repoUrl: 'https://github.com/Hansel-vlnt/mata-mata',
    architectureNotes: [
      'Area iris dinormalisasi sebelum diubah menjadi vektor fitur.',
      'Margin ArcFace menjaga jarak antar identitas tetap tegas.',
      'Cosine Similarity menyaring akses dari citra asing.',
    ],
    featured: false,
  },
  {
    id: 'face-recog',
    code: 'EXP-04',
    name: 'face-recog-Huggingface',
    category: 'Face Recognition',
    summary:
      'Login wajah langsung dari kamera peramban berbasis vektor embedding.',
    highlights: [
      'Alur penuh dari daftar wajah (/register) sampai verifikasi kamera (/login).',
    ],
    stack: ['HuggingFace', 'Face Embeddings', 'Python', 'WebRTC Camera', 'HTML/JS'],
    repoUrl: 'https://github.com/Hansel-vlnt/face-recog-Huggingface',
    architectureNotes: [
      'Rute /register menyimpan vektor wajah pengguna di server.',
      'Rute /login mencocokkan tangkapan kamera ke data embedding.',
      'Pelacakan wajah berjalan langsung di peramban.',
    ],
    featured: false,
  },
];

export const STACK_ROWS: StackRow[] = [
  {
    label: 'Agen & LLM',
    items: ['LangGraph', 'Model Context Protocol (MCP)', 'Ollama', '9Router', 'Agent Evals'],
  },
  {
    label: 'Visi & Model',
    items: ['ArcFace Metric Learning', 'HuggingFace', 'Cosine Similarity', 'Biometric Verification', 'NumPy'],
  },
  {
    label: 'Bahasa & Kerja',
    items: ['Python', 'Astral uv', 'httpx', 'TypeScript', 'React', 'Astro', 'Git'],
  },
];

export const DESIGN_REFERENCES: DesignReference[] = [
  {
    niche: 'Poolcore',
    source: 'Jared Pike',
    application: 'Ubin putih, langit difus, dan pantulan air tanpa rasa cemas.',
  },
  {
    niche: 'Helvetica Aqua',
    source: 'CARI',
    application: 'Kaca bening, embun, dan kilau tipis era akhir 2000-an.',
  },
  {
    niche: 'Non-Places',
    source: 'Marc Augé · CDG T1',
    application: 'Penanda ruang singkat dan jam lokal seperti koridor terminal.',
  },
  {
    niche: 'Threshold',
    source: 'Salk Institute',
    application: 'Ruang kosong yang sengaja dibiarkan agar pandangan sampai ke cakrawala.',
  },
];
