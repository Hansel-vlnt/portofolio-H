import type { AiProject } from '../data/portfolio';

type CleanupFn = () => void;

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * EXP-01: Bludai interactive DAG handoff & 3-color DFS cycle validation simulator.
 */
function mountBludaiSimulator(root: HTMLElement): CleanupFn {
  interface AgentNode {
    id: string;
    role: string;
    depth: number;
    bundle: string;
    tools: string[];
    route: string;
  }

  const nodes: AgentNode[] = [
    {
      id: 'supervisor',
      role: 'Root Supervisor',
      depth: 0,
      bundle: 'agents/supervisor/config.json',
      tools: ['delegate_to_sub_supervisor', 'delegate_to_worker_eval'],
      route: '9Router -> primary',
    },
    {
      id: 'sub_supervisor',
      role: 'Sub-Supervisor',
      depth: 1,
      bundle: 'agents/sub_supervisor/config.json',
      tools: ['delegate_to_worker_code'],
      route: '9Router -> planner',
    },
    {
      id: 'worker_code',
      role: 'Code Worker',
      depth: 2,
      bundle: 'agents/worker_code/config.json',
      tools: ['fs_read', 'fs_patch'],
      route: '9Router -> coder',
    },
    {
      id: 'worker_eval',
      role: 'Eval Worker',
      depth: 1,
      bundle: 'agents/worker_eval/config.json',
      tools: ['pytest_run', 'schema_check'],
      route: '9Router -> verifier',
    },
  ];

  let selectedId = 'supervisor';
  let hasCycle = false;
  let fanoutActive = false;
  let fanoutStep = 0;
  let timerId: number | null = null;

  const stopTimer = () => {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
  };

  const header = el('div', 'sim-header');
  header.append(
    el('span', 'sim-kicker', 'Interactive · DAG Runtime & Validator'),
    el('span', 'sim-status', '200 OK · Acyclic')
  );
  const statusBadge = header.lastElementChild as HTMLElement;

  const controls = el('div', 'sim-controls');
  const fanoutBtn = el('button', 'sim-btn sim-btn-accent', 'Run Send() Fan-out');
  fanoutBtn.type = 'button';
  const cycleBtn = el('button', 'sim-btn', 'Inject Cycle (A -> B -> A)');
  cycleBtn.type = 'button';
  cycleBtn.setAttribute('aria-pressed', 'false');
  controls.append(fanoutBtn, cycleBtn);

  const graph = el('div', 'sim-dag-grid');
  const nodeButtons = new Map<string, HTMLButtonElement>();
  for (const node of nodes) {
    const btn = el('button', 'sim-node');
    btn.type = 'button';
    btn.dataset.nodeId = node.id;
    btn.append(
      el('span', 'sim-node-id', node.id),
      el('span', 'sim-node-meta', `${node.role} · d=${node.depth}`)
    );
    btn.addEventListener('click', () => {
      selectedId = node.id;
      render();
    });
    nodeButtons.set(node.id, btn);
    graph.append(btn);
  }

  const edgeBar = el('div', 'sim-edge-bar');
  const consoleBox = el('pre', 'sim-code');

  fanoutBtn.addEventListener('click', () => {
    stopTimer();
    if (hasCycle) {
      fanoutActive = false;
      render();
      return;
    }
    fanoutActive = true;
    fanoutStep = 1;
    render();
    timerId = window.setInterval(() => {
      fanoutStep += 1;
      if (fanoutStep > 3) {
        stopTimer();
        fanoutStep = 3;
      }
      render();
    }, 650);
  });

  cycleBtn.addEventListener('click', () => {
    stopTimer();
    hasCycle = !hasCycle;
    fanoutActive = false;
    fanoutStep = 0;
    cycleBtn.setAttribute('aria-pressed', String(hasCycle));
    cycleBtn.textContent = hasCycle ? 'Remove Cycle' : 'Inject Cycle (A -> B -> A)';
    render();
  });

  function render() {
    const active = nodes.find((n) => n.id === selectedId) ?? nodes[0];

    statusBadge.textContent = hasCycle
      ? '422 Rejected · Cycle Found'
      : fanoutActive && fanoutStep < 3
        ? `Running Send() · Phase ${fanoutStep}/3`
        : fanoutActive && fanoutStep === 3
          ? '200 OK · Fan-out Merged'
          : '200 OK · Acyclic DAG';
    statusBadge.classList.toggle('is-error', hasCycle);

    const activeWave = new Set<string>();
    if (fanoutActive && !hasCycle) {
      if (fanoutStep === 1) {
        activeWave.add('supervisor');
      } else if (fanoutStep === 2) {
        activeWave.add('sub_supervisor');
        activeWave.add('worker_eval');
      } else if (fanoutStep >= 3) {
        activeWave.add('worker_code');
        activeWave.add('worker_eval');
        activeWave.add('supervisor');
      }
    }

    nodeButtons.forEach((btn, id) => {
      btn.classList.toggle('is-selected', id === active.id);
      btn.classList.toggle('is-pulsing', activeWave.has(id));
      btn.classList.toggle('is-cycle', hasCycle && (id === 'supervisor' || id === 'worker_code'));
    });

    const edges = [
      'supervisor -> sub_supervisor',
      'supervisor -> worker_eval',
      'sub_supervisor -> worker_code',
    ];
    if (hasCycle) {
      edges.push('worker_code -> supervisor [BACK-EDGE]');
    }
    edgeBar.replaceChildren(
      ...edges.map((label) => {
        const span = el('span', 'sim-edge-pill', label);
        if (label.includes('BACK-EDGE')) span.classList.add('is-error');
        return span;
      })
    );

    if (hasCycle) {
      consoleBox.textContent = [
        'POST /api/agents/validate',
        'dfs_color[supervisor] = GRAY',
        'dfs_color[sub_supervisor] = GRAY',
        'dfs_color[worker_code] = GRAY -> edge(supervisor) == GRAY',
        'ERROR 422: Cycle detected (supervisor -> sub_supervisor -> worker_code -> supervisor)',
        'Atomic disk save aborted. Existing agents/ untouched.',
      ].join('\n');
    } else if (fanoutActive) {
      const lines = [
        `# LangGraph Send() parallel fan-out (phase ${fanoutStep}/3)`,
        '1. supervisor emits Send("sub_supervisor") + Send("worker_eval")',
      ];
      if (fanoutStep >= 2) {
        lines.push('2. sub_supervisor recurses AgentRuntime (depth=1/3) -> delegate_to_worker_code');
      }
      if (fanoutStep >= 3) {
        lines.push('3. worker_code + worker_eval converge via 9Router -> supervisor final state');
      }
      consoleBox.textContent = lines.join('\n');
    } else {
      consoleBox.textContent = [
        `bundle:  ${active.bundle}`,
        `prompt:  agents/${active.id}/prompt.md`,
        `schema:  Pydantic v2 AgentConfig (max_delegation_depth=3)`,
        `tools:   [${active.tools.join(', ')}]`,
        `router:  ${active.route}`,
      ].join('\n');
    }
  }

  root.replaceChildren(header, controls, graph, edgeBar, consoleBox);
  render();
  return stopTimer;
}

/**
 * EXP-02: ag-mcp-local-llm interactive MCP stdio -> httpx -> Ollama request-path trace.
 */
function mountLocalLlmSimulator(root: HTMLElement): CleanupFn {
  interface TaskPreset {
    id: string;
    label: string;
    tool: string;
    cloudTokens: number;
    payload: string;
  }

  const tasks: TaskPreset[] = [
    {
      id: 'scan',
      label: 'File Scan (48 KB)',
      tool: 'analyze_large_file',
      cloudTokens: 14820,
      payload: '{"path":"src/pipeline.py","focus":"memory leaks"}',
    },
    {
      id: 'logs',
      label: 'Log Triage (1.2k lines)',
      tool: 'inspect_logs',
      cloudTokens: 19450,
      payload: '{"source":"runtime.log","level":"ERROR"}',
    },
    {
      id: 'gen',
      label: 'Codegen Draft',
      tool: 'generate_local_code',
      cloudTokens: 6340,
      payload: '{"lang":"python","spec":"async httpx retry helper"}',
    },
  ];

  const localStages = [
    { id: 'ide', name: 'IDE Client', sub: 'Antigravity / Cursor' },
    { id: 'mcp', name: 'MCP stdio', sub: 'server.py JSON-RPC' },
    { id: 'httpx', name: 'httpx Async', sub: 'POST /api/generate' },
    { id: 'ollama', name: 'Ollama :11434', sub: 'Local GPU VRAM' },
  ];

  const cloudStages = [
    { id: 'ide', name: 'IDE Client', sub: 'Context Window' },
    { id: 'https', name: 'Cloud HTTPS', sub: 'External API' },
    { id: 'remote', name: 'Hosted LLM', sub: 'Metered Quota' },
  ];

  let mode: 'local' | 'cloud' = 'local';
  let taskIdx = 0;
  let stageIdx = 1;

  const header = el('div', 'sim-header');
  header.append(
    el('span', 'sim-kicker', 'Interactive · MCP Offload Path'),
    el('span', 'sim-status', '0 Cloud Tokens')
  );
  const statusBadge = header.lastElementChild as HTMLElement;

  const modeBar = el('div', 'sim-controls');
  const localBtn = el('button', 'sim-btn sim-btn-accent', 'Local GPU (Ollama :11434)');
  localBtn.type = 'button';
  const cloudBtn = el('button', 'sim-btn', 'Cloud API Baseline');
  cloudBtn.type = 'button';
  modeBar.append(localBtn, cloudBtn);

  const taskBar = el('div', 'sim-controls');
  const taskButtons = tasks.map((task, idx) => {
    const btn = el('button', 'sim-pill-btn', task.label);
    btn.type = 'button';
    btn.addEventListener('click', () => {
      taskIdx = idx;
      render();
    });
    taskBar.append(btn);
    return btn;
  });

  const stageRow = el('div', 'sim-stage-row');
  const metricsRow = el('div', 'sim-metrics-row');
  const consoleBox = el('pre', 'sim-code');

  localBtn.addEventListener('click', () => {
    mode = 'local';
    stageIdx = Math.min(stageIdx, localStages.length - 1);
    render();
  });

  cloudBtn.addEventListener('click', () => {
    mode = 'cloud';
    stageIdx = Math.min(stageIdx, cloudStages.length - 1);
    render();
  });

  function render() {
    const task = tasks[taskIdx];
    const stages = mode === 'local' ? localStages : cloudStages;
    const clampedIdx = Math.min(stageIdx, stages.length - 1);
    const activeStage = stages[clampedIdx];

    localBtn.classList.toggle('sim-btn-accent', mode === 'local');
    cloudBtn.classList.toggle('sim-btn-accent', mode === 'cloud');
    localBtn.setAttribute('aria-pressed', String(mode === 'local'));
    cloudBtn.setAttribute('aria-pressed', String(mode === 'cloud'));

    taskButtons.forEach((btn, idx) => {
      btn.classList.toggle('is-selected', idx === taskIdx);
      btn.setAttribute('aria-pressed', String(idx === taskIdx));
    });

    statusBadge.textContent =
      mode === 'local'
        ? '0 Cloud Tokens Burned'
        : `${task.cloudTokens.toLocaleString('en-US')} Cloud Tokens`;
    statusBadge.classList.toggle('is-error', mode === 'cloud');

    stageRow.replaceChildren(
      ...stages.map((st, idx) => {
        const btn = el('button', 'sim-stage-btn');
        btn.type = 'button';
        btn.classList.toggle('is-selected', idx === clampedIdx);
        btn.append(
          el('span', 'sim-stage-title', `${idx + 1}. ${st.name}`),
          el('span', 'sim-stage-sub', st.sub)
        );
        btn.addEventListener('click', () => {
          stageIdx = idx;
          render();
        });
        return btn;
      })
    );

    const metricItems =
      mode === 'local'
        ? [
            ['Transport', 'MCP 2.0+ stdio'],
            ['Endpoint', '127.0.0.1:11434'],
            ['Cloud Quota', '0 tokens'],
          ]
        : [
            ['Transport', 'External HTTPS'],
            ['Endpoint', 'Remote API'],
            ['Cloud Quota', `-${task.cloudTokens.toLocaleString('en-US')} tok`],
          ];

    metricsRow.replaceChildren(
      ...metricItems.map(([k, v]) => {
        const box = el('div', 'sim-metric');
        box.append(el('span', 'sim-metric-k', k), el('span', 'sim-metric-v', v));
        return box;
      })
    );

    if (mode === 'local') {
      const payloads: Record<string, string> = {
        ide: [
          `# Hop 1: IDE Client invokes MCP tool`,
          `{"jsonrpc":"2.0","method":"tools/call",`,
          ` "params":{"name":"${task.tool}","arguments":${task.payload}}}`,
        ].join('\n'),
        mcp: [
          `# Hop 2: server.py receives stdio frame`,
          `transport: MCP 2.0+ stdio (non-blocking event loop)`,
          `action:    validate tool args -> dispatch async httpx client`,
          `isolation: raw 48 KB body stays outside cloud context`,
        ].join('\n'),
        httpx: [
          `# Hop 3: async httpx POST`,
          `POST http://127.0.0.1:11434/api/generate`,
          `{"model":"qwen2.5-coder:7b","stream":false,"prompt":"<${task.tool}>"}`,
        ].join('\n'),
        ollama: [
          `# Hop 4: Local GPU response returned to IDE`,
          `status:        200 OK (local VRAM inference)`,
          `summary_sent:  compact diff / findings only`,
          `cloud_tokens:  0`,
        ].join('\n'),
      };
      consoleBox.textContent = payloads[activeStage.id] ?? '';
    } else {
      consoleBox.textContent = [
        `# Baseline without ag-mcp-local-llm (${activeStage.name})`,
        `request:       uploads full raw input to remote context window`,
        `cloud_tokens:  ${task.cloudTokens.toLocaleString('en-US')} tokens consumed`,
        `tradeoff:      faster quota exhaustion on repetitive scans & logs`,
      ].join('\n');
    }
  }

  root.replaceChildren(header, modeBar, taskBar, stageRow, metricsRow, consoleBox);
  render();
  return () => {};
}

/**
 * EXP-03: gemini-app-mcp interactive bidirectional Windows UIA & handoff ledger stepper.
 */
function mountGeminiMcpSimulator(root: HTMLElement): CleanupFn {
  interface SyncStep {
    index: number;
    label: string;
    activeNode: 'agent' | 'bridge' | 'gemini';
    direction: string;
    summary: string;
    ledger: string;
  }

  const steps: SyncStep[] = [
    {
      index: 1,
      label: '1. Dispatch',
      activeNode: 'agent',
      direction: 'Antigravity -> src/server.py (MCP stdio)',
      summary: 'Coding agent sends JSON-RPC tool call and creates handoff/task_04.md.',
      ledger: JSON.stringify(
        {
          task_id: 'task_04',
          file: 'handoff/task_04.md',
          channel: 'mcp-stdio',
          state: 'dispatched',
          uia_target: 'Gemini.exe',
        },
        null,
        2
      ),
    },
    {
      index: 2,
      label: '2. UIA Inject',
      activeNode: 'bridge',
      direction: 'src/server.py -> Gemini.exe (Windows UIA)',
      summary: 'Native Windows UI Automation binds directly to Gemini.exe. Zero browser tabs or API keys.',
      ledger: JSON.stringify(
        {
          task_id: 'task_04',
          uia_handle: 'WindowControl(Name="Gemini")',
          state: 'awaiting_response',
          browser_extensions: 0,
          api_keys_required: false,
        },
        null,
        2
      ),
    },
    {
      index: 3,
      label: '3. Capture',
      activeNode: 'gemini',
      direction: 'Gemini.exe -> src/server.py (UIA Tree Read)',
      summary: 'UIA tree observer detects stable completion and extracts structured output.',
      ledger: JSON.stringify(
        {
          task_id: 'task_04',
          source: 'Gemini.exe',
          state: 'captured',
          output_file: 'handoff/task_04_result.md',
          chars: 1842,
        },
        null,
        2
      ),
    },
    {
      index: 4,
      label: '4. Sync Ledger',
      activeNode: 'bridge',
      direction: 'handoff/ledger.json <-> Antigravity',
      summary: 'Ledger commits completed state so both agents share one durable handoff timeline.',
      ledger: JSON.stringify(
        {
          task_id: 'task_04',
          state: 'completed',
          synced_files: ['handoff/ledger.json', 'handoff/task_04.md'],
          status: 'ok',
        },
        null,
        2
      ),
    },
  ];

  let stepIdx = 0;

  const header = el('div', 'sim-header');
  header.append(
    el('span', 'sim-kicker', 'Interactive · Bidirectional UIA Ledger'),
    el('span', 'sim-status', 'Step 1 / 4')
  );
  const statusBadge = header.lastElementChild as HTMLElement;

  const stepBar = el('div', 'sim-controls');
  const stepButtons = steps.map((st, idx) => {
    const btn = el('button', 'sim-pill-btn', st.label);
    btn.type = 'button';
    btn.addEventListener('click', () => {
      stepIdx = idx;
      render();
    });
    stepBar.append(btn);
    return btn;
  });

  const navBtn = el('button', 'sim-btn sim-btn-accent', 'Step Forward ->');
  navBtn.type = 'button';
  navBtn.addEventListener('click', () => {
    stepIdx = (stepIdx + 1) % steps.length;
    render();
  });
  stepBar.append(navBtn);

  const topology = el('div', 'sim-topo-row');
  const topoNodes = [
    { id: 'agent', title: 'Antigravity', sub: 'MCP Client' },
    { id: 'bridge', title: 'src/server.py', sub: 'JSON-RPC + UIA' },
    { id: 'gemini', title: 'Gemini.exe', sub: 'Windows Desktop' },
  ] as const;

  const topoMap = new Map<string, HTMLElement>();
  for (const t of topoNodes) {
    const box = el('div', 'sim-topo-node');
    box.append(el('span', 'sim-stage-title', t.title), el('span', 'sim-stage-sub', t.sub));
    topoMap.set(t.id, box);
    topology.append(box);
  }

  const caption = el('p', 'sim-caption');
  const consoleBox = el('pre', 'sim-code');

  function render() {
    const cur = steps[stepIdx];
    statusBadge.textContent = `Step ${cur.index} / ${steps.length} · ${cur.label.slice(3)}`;

    stepButtons.forEach((btn, idx) => {
      btn.classList.toggle('is-selected', idx === stepIdx);
      btn.setAttribute('aria-current', idx === stepIdx ? 'step' : 'false');
    });

    topoMap.forEach((box, id) => {
      box.classList.toggle('is-selected', id === cur.activeNode);
    });

    caption.textContent = `${cur.direction} · ${cur.summary}`;
    consoleBox.textContent = `# handoff/ledger.json\n${cur.ledger}`;
  }

  root.replaceChildren(header, stepBar, topology, caption, consoleBox);
  render();
  return () => {};
}

let activeCleanup: CleanupFn | null = null;

export function mountSimulator(container: HTMLElement, project: AiProject): void {
  activeCleanup?.();
  activeCleanup = null;

  if (project.id === 'bludai') {
    activeCleanup = mountBludaiSimulator(container);
  } else if (project.id === 'ag-mcp-local-llm') {
    activeCleanup = mountLocalLlmSimulator(container);
  } else if (project.id === 'gemini-app-mcp') {
    activeCleanup = mountGeminiMcpSimulator(container);
  }
}

export function unmountSimulator(): void {
  activeCleanup?.();
  activeCleanup = null;
}
