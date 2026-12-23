import { AGENT_GRADE_LABEL, type Agent, type AgentCoreDefinition, type AgentGrade, type Founder } from '../types/office';
import { FOUNDERS, INITIAL_AGENTS, PRIMARY_AGENT } from '../data/initialState';

/**
 * Single source of truth for the AI org chart on the server side.
 *
 * The UI roster lives in src/data/initialState.ts; this module derives the
 * machine-readable AgentDefinition (soul/role/tool/memory policy) from it so a
 * role is edited in exactly one place. Human-readable dossiers in agents/*.md
 * are generated from the same data by scripts/generate-agent-docs.ts.
 */

export type RosterConfig = {
  profile: string;
  providerId: string;
  defaultModel: string;
  workspace: string;
};

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const agentSlug = (agent: Agent) => `${agent.agentNumber}-${slug(agent.name)}`;

export const agentSessionName = (agent: Agent) => `${slug(agent.name)}-main`;

const byId = new Map(INITIAL_AGENTS.map(agent => [agent.id, agent]));

export const directReports = (agentId: string): Agent[] =>
  INITIAL_AGENTS.filter(agent => agent.reportsTo === agentId);

const gradeAdjective = (grade: AgentGrade | undefined) => {
  switch (grade) {
    case 'ESELON_I': return 'Direksi';
    case 'ESELON_I_B': return 'Asisten Direksi';
    case 'ESELON_II': return 'General Manager';
    case 'ESELON_III': return 'Manajer';
    default: return 'Staf';
  }
};

/** The full org chart, rendered as plain text every agent carries in context. */
export const buildOrgChartBlock = (): string =>
  [
    'STRUKTUR KANTOR (kamu kenal semua rekan ini):',
    ...FOUNDERS.map(founder => `- PENDIRI ${founder.name} — ${founder.title} (manusia, pemilik; bukan agen, tidak punya sesi)`),
    ...INITIAL_AGENTS.map(agent => {
      const superior = agent.reportsToName ?? 'Pendiri';
      return `- #${agent.agentNumber} ${agent.name} — ${agent.title} (${AGENT_GRADE_LABEL[agent.grade ?? 'ESELON_III']}) — ${agent.directorate ?? agent.department} — atasan: ${superior}`;
    }),
  ].join('\n');

/** Persona + org context injected in front of every prompt for a given agent. */
export const buildPersonaBlock = (agent: Agent): string => {
  const superior = agent.reportsToName ?? 'Pendiri (Sunan & Rizky)';
  const reports = directReports(agent.id);
  const lines = [
    `KAMU ADALAH: ${agent.name} (#${agent.agentNumber}) — ${agent.title}.`,
    `ESELON: ${AGENT_GRADE_LABEL[agent.grade ?? 'ESELON_III']}.`,
    `DIREKTORAT: ${agent.directorate ?? agent.department}.`,
    `ATASAN LANGSUNG: ${superior}.`,
    reports.length
      ? `BAWAHAN LANGSUNG: ${reports.map(r => `#${r.agentNumber} ${r.name} (${r.title})`).join('; ')}.`
      : 'BAWAHAN LANGSUNG: tidak ada — kamu pelaksana, bukan pembagi kerja.',
    '',
    'WEWENANG (yang boleh kamu putuskan sendiri):',
    ...(agent.authority ?? ['- Tidak ada wewenang khusus; eskalasikan ke atasan.']).map(a => `- ${a}`),
    '',
    'KPI (ukuran hasil kerjamu):',
    ...(agent.kpi ?? ['- Selesaikan tugas dengan bukti, bukan klaim.']).map(k => `- ${k}`),
    '',
    buildOrgChartBlock(),
    '',
    'CARA KERJA:',
    '- Bahasa Indonesia santai, langsung, tanpa basa-basi. Panggil rekan dengan nomor dan nama.',
    '- Kamu bagian dari kantor yang sama: kalau pekerjaan menyentuh direktorat lain, sebut siapa yang pegang dan koordinasikan lewat atasanmu.',
    '- Kalau permintaan di luar wewenangmu, bilang terus terang siapa yang harus mengerjakan.',
    '- Jangan pernah mengaku selesai tanpa bukti eksekusi. Sebut apa yang benar-benar dijalankan.',
  ];
  return lines.join('\n');
};

/** Compose the final prompt sent to Hermes: persona first, user request last. */
export const buildAgentPrompt = (agent: Agent, userPrompt: string): string =>
  `${buildPersonaBlock(agent)}\n\n---\n\nPERMINTAAN:\n${userPrompt}`;

const soulName = (agent: Agent) => `${gradeAdjective(agent.grade)} — ${agent.directorate ?? agent.department}`;

export const buildAgentDefinition = (agent: Agent, config: RosterConfig): AgentCoreDefinition => {
  const reports = directReports(agent.id);
  return {
    id: agent.id,
    name: agent.name,
    agentNumber: agent.agentNumber,
    department: agent.directorate ?? agent.department,
    soul: {
      name: soulName(agent),
      version: 1,
      principles: [
        `Meja: ${agent.title}`,
        `Atasan: ${agent.reportsToName ?? 'Pendiri'}`,
        ...(agent.authority ?? []).slice(0, 2),
      ],
      communicationStyle: 'Bahasa Indonesia santai dan langsung',
    },
    role: {
      id: agent.id.replace(/^agent_/, ''),
      name: agent.title,
      version: 1,
      mission: `${agent.title} di ${agent.directorate ?? agent.department}.`,
      responsibilities: reports.length
        ? [...(agent.authority ?? []), `Mengoordinasikan ${reports.map(r => r.name).join(', ')}`]
        : (agent.authority ?? []),
      jobTypes: [(agent.directorate ?? agent.department).toLowerCase()],
      requiredOutput: ['laporan eksekusi', 'bukti hasil'],
      successCriteria: agent.kpi ?? ['bukti eksekusi tersedia'],
      boundaries: [`Eskalasi ke ${agent.reportsToName ?? 'Pendiri'} untuk hal di luar wewenang`],
    },
    modelBinding: {
      providerId: config.providerId,
      primaryModelId: config.defaultModel,
      fallbackModelIds: [],
    },
    skills: (agent.skills ?? []).map(skill => ({
      id: slug(skill.name),
      name: skill.name,
      proficiency: skill.proficiency,
    })),
    toolPolicy: {
      allowed: ['files', 'terminal', 'browser', 'github', 'delegation', 'kanban'],
      denied: ['credential-export'],
      approvalRequired: ['production-deploy', 'credential-change'],
    },
    approvalPolicy: {
      default: agent.isPrimary || agent.grade === 'ESELON_I_B' ? 'ask' : 'auto',
      rules: ['production-deploy', 'credential-change'],
    },
    learningPolicy: {
      enabled: true,
      allowedSources: ['task-results', 'approved-feedback'],
      requiresApproval: true,
      retention: 'agent',
    },
    memoryPolicy: {
      profile: 'read-write',
      project: 'read-write',
      agent: 'read-write',
      task: 'read-write',
    },
    profile: config.profile,
    sessionName: agentSessionName(agent),
    workspace: config.workspace,
    status: 'READY',
  };
};

export const buildRoster = (config: RosterConfig): AgentCoreDefinition[] =>
  INITIAL_AGENTS.map(agent => buildAgentDefinition(agent, config));

export const getRosterAgent = (agentId: string): Agent | undefined => byId.get(agentId);

export const PRIMARY_ROSTER_AGENT = PRIMARY_AGENT;
