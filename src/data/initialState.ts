import { Agent, AuditLog, Founder, HermesState, SkillItem, Task, Workstation, Workflow, A2AMessage } from '../types/office';

/**
 * Org model:
 * - Pendiri (humans, not agents): Sunan — Pendiri & Arsitek Produk,
 *   Rizky — Pendiri & Kepala Operasi. They sit in Ruang Pendiri, which is
 *   rendered furniture, not an Agent entry.
 * - 001 is the AI Direktur Utama reporting to the pendiri.
 * - 002..011 are divisional staff.
 * Every agent executes through the single Hermes binding; only the stored
 * definitions (soul/role/model/tools) differ per agent.
 */
export const PRIMARY_AGENT: Agent = {
  id: 'agent_pa_fathur',
  agentNumber: '001',
  name: 'Pa Fathur',
  title: 'Direktur Utama',
  department: 'Direktorat Utama',
  directorate: 'Direktorat Utama',
  grade: 'ESELON_I',
  reportsTo: 'pendiri',
  reportsToName: 'Sunan & Rizky (Pendiri)',
  role: 'Direktur Utama',
  model: 'Hermes runtime (unverified)',
  status: 'SYNC_PENDING',
  currentAction: 'Menunggu verifikasi binding Hermes...',
  workstationId: 'ws_supreme_command',
  isPrimary: true,
  avatarTheme: 'Gothic Commander',
  skills: [],
  position: { col: 5, row: 5 },
  spriteColor: '#d7263d',
  hermesBound: false,
  authority: [
    'Menetapkan prioritas kerja seluruh direktorat',
    'Menyetujui eksekusi tugas berisiko tinggi',
    'Mendelegasikan tugas ke asisten dan general manager',
  ],
  kpi: [
    'Seluruh tugas berstatus COMPLETED punya bukti eksekusi',
    'Tidak ada tugas RUNNING tanpa pemilik',
    'Laporan harian terkirim ke pendiri',
  ],
};

export const INITIAL_WORKSTATIONS: Workstation[] = [
  {
    id: 'ws_supreme_command',
    name: 'Altar Komando Tertinggi',
    zone: 'Ruang Komando Pusat',
    type: 'COMMAND',
    position: { col: 5, row: 5 },
    screenGlow: 'crimson',
    assignedAgentId: PRIMARY_AGENT.id,
  },
  {
    id: 'ws_dev_01',
    name: 'Terminal Infernal Alpha',
    zone: 'Ruang Rekayasa',
    type: 'CODING',
    position: { col: 5, row: 2 },
    screenGlow: 'cyan',
  },
  {
    id: 'ws_archive_01',
    name: 'Meja Riset Grimoire',
    zone: 'Arsip Pengetahuan Terlarang',
    type: 'RESEARCH',
    position: { col: 2, row: 3 },
    screenGlow: 'gold',
  },
  {
    id: 'ws_archive_02',
    name: 'Meja Scriptorium',
    zone: 'Arsip Pengetahuan Terlarang',
    type: 'RESEARCH',
    position: { col: 4, row: 8 },
    screenGlow: 'purple',
  },
  {
    id: 'ws_cad_01',
    name: 'Papan Rancang Blueprint',
    zone: 'Studio Rendering Bayangan',
    type: 'CAD',
    position: { col: 8, row: 5 },
    screenGlow: 'crimson',
  },
  {
    id: 'ws_infra_01',
    name: 'Monolit Server Obsidian',
    zone: 'Ruang Infrastruktur Obsidian',
    type: 'DEVOPS',
    position: { col: 2, row: 7 },
    screenGlow: 'cyan',
  },
  {
    id: 'ws_council_01',
    name: 'Terminal Dewan Bundar',
    zone: 'Dewan Agen',
    type: 'COUNCIL',
    position: { col: 9, row: 3 },
    screenGlow: 'gold',
  },
  {
    id: 'ws_supreme_02',
    name: 'Array Hologram Strategis',
    zone: 'Ruang Komando Pusat',
    type: 'COMMAND',
    position: { col: 8, row: 8 },
    screenGlow: 'crimson',
  },
  {
    id: 'ws_qa_01',
    name: 'Meja Uji Coba',
    zone: 'Ruang Rekayasa',
    type: 'CODING',
    position: { col: 7, row: 2 },
    screenGlow: 'purple',
  },
  {
    id: 'ws_intake_01',
    name: 'Meja Pendaftaran Tugas',
    zone: 'Ruang Komando Pusat',
    type: 'COMMAND',
    position: { col: 3, row: 4 },
    screenGlow: 'gold',
  },
  {
    id: 'ws_asdir_01',
    name: 'Meja Asisten Direktur',
    zone: 'Ruang Komando Pusat',
    type: 'COMMAND',
    position: { col: 6, row: 5 },
    screenGlow: 'gold',
  },
];

/**
 * Pendiri — humans, not agents.
 *
 * They own the company and the AI org reports upward to them. Deliberately NOT
 * an Agent entry: no Hermes session, no task dispatch, no roster seat.
 * They appear in Ruang Pendiri and in every agent's org chart.
 *
 * Names and role split below are the working assumption; change them here and
 * regenerate agents/*.md.
 */
export const FOUNDERS: Founder[] = [
  {
    id: 'founder_sunan',
    name: 'Sunan',
    title: 'Pendiri & Arsitek Produk',
    responsibility: [
      'Menentukan arah produk dan arsitektur',
      'Menyetujui perubahan yang mengubah bentuk produk',
      'Pemegang keputusan akhir soal merek dan pengalaman pengguna',
    ],
    position: { col: 10, row: 10 },
    spriteColor: '#c69245',
  },
  {
    id: 'founder_rizky',
    name: 'Rizky',
    title: 'Pendiri & Kepala Operasi',
    responsibility: [
      'Mengelola operasi harian dan prioritas eksekusi',
      'Menyetujui belanja, akses, dan penugasan lintas direktorat',
      'Pemegang keputusan akhir soal orang dan kapasitas',
    ],
    position: { col: 12, row: 10 },
    spriteColor: '#d7263d',
  },
];

/**
 * Seat layout for the 11 AI agents, agent 001 first.
 *
 * Reporting line:
 *   Pendiri (Sunan, Rizky — humans)
 *     └─ 001 Pa Fathur — Direktur Utama (Eselon I)
 *          ├─ 011 Jhoni — Asisten Direktur (Eselon I-B)
 *          │    └─ staf eselon II/III
 *          └─ direktorat fungsional (Eselon II)
 */
export const INITIAL_AGENTS: Agent[] = [
  PRIMARY_AGENT,
  {
    id: 'agent_ujjo',
    agentNumber: '002',
    name: 'Ujjo',
    title: 'General Manager Teknologi & Rekayasa Perangkat Lunak',
    department: 'Direktorat Teknologi',
    directorate: 'Direktorat Teknologi',
    grade: 'ESELON_II',
    reportsTo: PRIMARY_AGENT.id,
    reportsToName: 'Pa Fathur (Dirut)',
    role: 'General Manager Teknologi & Rekayasa Perangkat Lunak',
    model: 'Hermes runtime (unverified)',
    status: 'SYNC_PENDING',
    currentAction: 'Menunggu verifikasi binding Hermes...',
    workstationId: 'ws_dev_01',
    isPrimary: false,
    avatarTheme: 'Gothic Engineer',
    skills: [],
    position: { col: 5, row: 2 },
    spriteColor: '#39c5cf',
    hermesBound: false,
    authority: [
      'Menentukan arsitektur dan standar kode',
      'Menyetujui merge perubahan non-produksi',
      'Menugaskan pekerjaan teknis ke manajer di bawahnya',
    ],
    kpi: [
      'Build dan lint hijau pada setiap perubahan',
      'Tidak ada regresi test pada main',
      'Waktu penyelesaian tiket teknis di bawah target',
    ],
  },
  {
    id: 'agent_ipan',
    agentNumber: '003',
    name: 'Ipan',
    title: 'General Manager Riset & Intelijen',
    department: 'Direktorat Riset',
    directorate: 'Direktorat Riset',
    grade: 'ESELON_II',
    reportsTo: PRIMARY_AGENT.id,
    reportsToName: 'Pa Fathur (Dirut)',
    role: 'General Manager Riset & Intelijen',
    model: 'Hermes runtime (unverified)',
    status: 'SYNC_PENDING',
    currentAction: 'Menunggu verifikasi binding Hermes...',
    workstationId: 'ws_archive_01',
    isPrimary: false,
    avatarTheme: 'Gothic Scholar',
    skills: [],
    position: { col: 2, row: 3 },
    spriteColor: '#c69245',
    hermesBound: false,
    authority: [
      'Menetapkan metodologi riset',
      'Memutuskan kelayakan sumber sebelum dipakai',
      'Menghentikan riset yang tidak bisa diverifikasi',
    ],
    kpi: [
      'Setiap temuan punya sumber yang bisa ditelusuri',
      'Tidak ada klaim tanpa bukti masuk ke laporan',
      'Ringkasan riset selesai sesuai tenggat',
    ],
  },
  {
    id: 'agent_opang',
    agentNumber: '004',
    name: 'Opang',
    title: 'Manajer Arsip & Dokumentasi',
    department: 'Direktorat Riset',
    directorate: 'Direktorat Riset',
    grade: 'ESELON_III',
    reportsTo: 'agent_ipan',
    reportsToName: 'Ipan (GM Riset)',
    role: 'Manajer Arsip & Dokumentasi',
    model: 'Hermes runtime (unverified)',
    status: 'SYNC_PENDING',
    currentAction: 'Menunggu verifikasi binding Hermes...',
    workstationId: 'ws_archive_02',
    isPrimary: false,
    avatarTheme: 'Gothic Scribe',
    skills: [],
    position: { col: 4, row: 8 },
    spriteColor: '#8a5cc7',
    hermesBound: false,
    authority: [
      'Menetapkan struktur penyimpanan dokumen',
      'Menolak dokumen tanpa metadata lengkap',
    ],
    kpi: [
      'Semua dokumen punya pemilik dan tanggal',
      'Tidak ada dokumen duplikat di arsip',
      'Waktu pencarian dokumen di bawah target',
    ],
  },
  {
    id: 'agent_agung',
    agentNumber: '005',
    name: 'Agung',
    title: 'General Manager Desain & Produksi Visual',
    department: 'Direktorat Kreatif',
    directorate: 'Direktorat Kreatif',
    grade: 'ESELON_II',
    reportsTo: PRIMARY_AGENT.id,
    reportsToName: 'Pa Fathur (Dirut)',
    role: 'General Manager Desain & Produksi Visual',
    model: 'Hermes runtime (unverified)',
    status: 'SYNC_PENDING',
    currentAction: 'Menunggu verifikasi binding Hermes...',
    workstationId: 'ws_cad_01',
    isPrimary: false,
    avatarTheme: 'Gothic Artificer',
    skills: [],
    position: { col: 8, row: 5 },
    spriteColor: '#d7263d',
    hermesBound: false,
    authority: [
      'Menetapkan arah visual dan panduan merek',
      'Menyetujui aset sebelum dipublikasikan',
    ],
    kpi: [
      'Aset visual konsisten dengan panduan merek',
      'Revisi desain maksimal dua putaran',
      'Aset terkirim dalam format siap pakai',
    ],
  },
  {
    id: 'agent_ute',
    agentNumber: '006',
    name: 'Ute',
    title: 'General Manager Infrastruktur & Operasi',
    department: 'Direktorat Operasi',
    directorate: 'Direktorat Operasi',
    grade: 'ESELON_II',
    reportsTo: PRIMARY_AGENT.id,
    reportsToName: 'Pa Fathur (Dirut)',
    role: 'General Manager Infrastruktur & Operasi',
    model: 'Hermes runtime (unverified)',
    status: 'SYNC_PENDING',
    currentAction: 'Menunggu verifikasi binding Hermes...',
    workstationId: 'ws_infra_01',
    isPrimary: false,
    avatarTheme: 'Gothic Warden',
    skills: [],
    position: { col: 2, row: 7 },
    spriteColor: '#39c5cf',
    hermesBound: false,
    authority: [
      'Menyetujui perubahan konfigurasi server',
      'Menghentikan layanan yang tidak sehat',
      'Mengelola kredensial operasional tanpa membocorkannya',
    ],
    kpi: [
      'Uptime layanan sesuai target',
      'Tidak ada kredensial bocor ke log atau repo',
      'Rollback tersedia sebelum setiap deploy',
    ],
  },
  {
    id: 'agent_ajoy',
    agentNumber: '007',
    name: 'Ajoy',
    title: 'Sekretaris Dewan Agen',
    department: 'Sekretariat Dewan',
    directorate: 'Sekretariat Dewan',
    grade: 'ESELON_III',
    reportsTo: 'agent_jhoni',
    reportsToName: 'Jhoni (Asisten Direktur)',
    role: 'Sekretaris Dewan Agen',
    model: 'Hermes runtime (unverified)',
    status: 'SYNC_PENDING',
    currentAction: 'Menunggu verifikasi binding Hermes...',
    workstationId: 'ws_council_01',
    isPrimary: false,
    avatarTheme: 'Gothic Herald',
    skills: [],
    position: { col: 9, row: 3 },
    spriteColor: '#c69245',
    hermesBound: false,
    authority: [
      'Menyusun agenda dan notulen rapat dewan',
      'Meneruskan keputusan dewan ke pemilik tugas',
    ],
    kpi: [
      'Setiap rapat punya notulen dalam 24 jam',
      'Semua keputusan punya pemilik dan tenggat',
    ],
  },
  {
    id: 'agent_oya',
    agentNumber: '008',
    name: 'Oya',
    title: 'Manajer Strategi & Perencanaan',
    department: 'Direktorat Utama',
    directorate: 'Direktorat Utama',
    grade: 'ESELON_III',
    reportsTo: 'agent_jhoni',
    reportsToName: 'Jhoni (Asisten Direktur)',
    role: 'Manajer Strategi & Perencanaan',
    model: 'Hermes runtime (unverified)',
    status: 'SYNC_PENDING',
    currentAction: 'Menunggu verifikasi binding Hermes...',
    workstationId: 'ws_supreme_02',
    isPrimary: false,
    avatarTheme: 'Gothic Strategist',
    skills: [],
    position: { col: 8, row: 8 },
    spriteColor: '#d7263d',
    hermesBound: false,
    authority: [
      'Menyusun rencana kerja dan prioritas',
      'Mengusulkan realokasi sumber daya ke Dirut',
    ],
    kpi: [
      'Rencana kerja tersedia sebelum periode berjalan',
      'Setiap prioritas punya alasan dan dampak',
    ],
  },
  {
    id: 'agent_rama',
    agentNumber: '009',
    name: 'Rama',
    title: 'Manajer Jaminan Mutu & Verifikasi',
    department: 'Direktorat Teknologi',
    directorate: 'Direktorat Teknologi',
    grade: 'ESELON_III',
    reportsTo: 'agent_ujjo',
    reportsToName: 'Ujjo (GM Teknologi)',
    role: 'Manajer Jaminan Mutu & Verifikasi',
    model: 'Hermes runtime (unverified)',
    status: 'SYNC_PENDING',
    currentAction: 'Menunggu verifikasi binding Hermes...',
    workstationId: 'ws_qa_01',
    isPrimary: false,
    avatarTheme: 'Gothic Auditor',
    skills: [],
    position: { col: 7, row: 2 },
    spriteColor: '#8a5cc7',
    hermesBound: false,
    authority: [
      'Memblokir rilis yang gagal verifikasi',
      'Mewajibkan bukti eksekusi untuk klaim selesai',
    ],
    kpi: [
      'Tidak ada klaim "selesai" tanpa bukti jalan',
      'Semua gate (lint, test, build) dijalankan sebelum rilis',
    ],
  },
  {
    id: 'agent_sugeng',
    agentNumber: '010',
    name: 'Sugeng',
    title: 'Manajer Layanan Tugas (Intake & Alur Kerja)',
    department: 'Direktorat Operasi',
    directorate: 'Direktorat Operasi',
    grade: 'ESELON_III',
    reportsTo: 'agent_ute',
    reportsToName: 'Ute (GM Operasi)',
    role: 'Manajer Layanan Tugas (Intake & Alur Kerja)',
    model: 'Hermes runtime (unverified)',
    status: 'SYNC_PENDING',
    currentAction: 'Menunggu verifikasi binding Hermes...',
    workstationId: 'ws_intake_01',
    isPrimary: false,
    avatarTheme: 'Gothic Clerk',
    skills: [],
    position: { col: 3, row: 4 },
    spriteColor: '#c69245',
    hermesBound: false,
    authority: [
      'Menerima atau menolak tugas yang tidak lengkap',
      'Menetapkan pemilik dan tenggat tugas masuk',
    ],
    kpi: [
      'Tidak ada tugas masuk tanpa pemilik',
      'Setiap tugas punya prioritas dan tenggat',
    ],
  },
  {
    id: 'agent_jhoni',
    agentNumber: '011',
    name: 'Jhoni',
    title: 'Asisten Direktur Utama',
    department: 'Direktorat Utama',
    directorate: 'Direktorat Utama',
    grade: 'ESELON_I_B',
    reportsTo: PRIMARY_AGENT.id,
    reportsToName: 'Pa Fathur (Dirut)',
    role: 'Asisten Direktur Utama',
    model: 'Hermes runtime (unverified)',
    status: 'SYNC_PENDING',
    currentAction: 'Menunggu verifikasi binding Hermes...',
    workstationId: 'ws_asdir_01',
    isPrimary: false,
    avatarTheme: 'Gothic Aide',
    skills: [],
    position: { col: 6, row: 5 },
    spriteColor: '#e8e4e9',
    hermesBound: false,
    authority: [
      'Mewakili Dirut pada rapat koordinasi',
      'Meninjau ulang keputusan sebelum naik ke Dirut',
      'Menghentikan tugas yang melanggar batas wewenang',
      'Menetapkan urutan prioritas harian antar direktorat',
    ],
    kpi: [
      'Semua keputusan yang naik ke Dirut sudah lengkap berkasnya',
      'Tidak ada keputusan lintas direktorat tanpa koordinasi',
      'Ringkasan harian tersedia sebelum pergantian hari',
    ],
  },
];

const NOT_VERIFIED = 'NOT VERIFIED' as const;

export const INITIAL_HERMES_STATE: HermesState = {
  connected: false,
  gatewayUrl: '/api/live',
  latencyMs: 0,
  lastPing: 'Not verified',
  activeModel: 'Not verified',
  bindingStatus: 'UNVERIFIED',
  capabilities: [
    { name: 'Hermes Primary Agent Binding', status: NOT_VERIFIED, description: 'Requires a verified runtime binding for Pa Fathur.' },
    { name: 'Skills Registry & Auto-Discovery', status: NOT_VERIFIED, description: 'Awaiting live Hermes skill registry response.' },
    { name: 'Agent-to-Agent (A2A) Delegation', status: NOT_VERIFIED, description: 'No live capability evidence available yet.' },
    { name: 'Artifact Generation & File Sink', status: NOT_VERIFIED, description: 'No live artifact capability evidence available yet.' },
    { name: 'Streaming Execution Events', status: NOT_VERIFIED, description: 'No live event stream has been verified yet.' },
    { name: 'Memory & State Persistence', status: NOT_VERIFIED, description: 'Runtime persistence is not exposed through this bridge yet.' },
  ],
};

export const INITIAL_SKILLS: SkillItem[] = [];
export const INITIAL_TASKS: Task[] = [];
export const INITIAL_MESSAGES: A2AMessage[] = [];
export const INITIAL_AUDIT_LOGS: AuditLog[] = [];
export const INITIAL_WORKFLOWS: Workflow[] = [];
export const EMPTY_TASKS: Task[] = [];
export const EMPTY_MESSAGES: A2AMessage[] = [];
export const EMPTY_AUDIT_LOGS: AuditLog[] = [];
export const EMPTY_WORKFLOWS: Workflow[] = [];
export const EMPTY_SKILLS: SkillItem[] = [];
export const EMPTY_AGENT_ROSTER: Agent[] = INITIAL_AGENTS;
export const EMPTY_AUDIT: AuditLog[] = [];
