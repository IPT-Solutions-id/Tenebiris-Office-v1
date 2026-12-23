#!/usr/bin/env node
/**
 * Generates agents/*.md dossiers from the single source of truth in
 * src/data/initialState.ts. Run: npx tsx scripts/generate-agent-docs.ts
 *
 * Never hand-edit files under agents/ — they are overwritten. Edit the roster,
 * then regenerate.
 */
import {mkdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {FOUNDERS, INITIAL_AGENTS} from '../src/data/initialState';
import {AGENT_GRADE_LABEL} from '../src/types/office';
import {agentSessionName, agentSlug, buildOrgChartBlock, directReports} from '../src/server/agentRoster';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, 'agents');
mkdirSync(outDir, {recursive: true});

const PENDIRI = FOUNDERS.map(f => `${f.name} (${f.title})`).join(' dan ');

// Founders get their own dossier: humans, owners, not dispatchable agents.
const founderLines = [
  '# 000 — Pendiri',
  '',
  'Dua orang ini pemilik perusahaan. Mereka **bukan agen**: tidak punya sesi Hermes,',
  'tidak bisa dikirimi tugas, tidak muncul di roster agen. Semua agen melapor ke mereka.',
  '',
  ...FOUNDERS.flatMap(founder => [
    `## ${founder.name}`,
    '',
    `**Jabatan:** ${founder.title}`,
    `**Ruang:** Ruang Pendiri (kol ${founder.position.col}, baris ${founder.position.row})`,
    `**Wewenang:**`,
    ...founder.responsibility.map(r => `- ${r}`),
    '',
  ]),
  '## Konteks kantor',
  '',
  '```',
  buildOrgChartBlock(),
  '```',
  '',
];

for (const agent of INITIAL_AGENTS) {
  const reports = directReports(agent.id);
  const superior = agent.reportsToName ?? PENDIRI;
  const lines = [
    `# ${agent.agentNumber} — ${agent.name}`,
    '',
    `**Jabatan:** ${agent.title}`,
    `**Eselon:** ${AGENT_GRADE_LABEL[agent.grade ?? 'ESELON_III']}`,
    `**Direktorat:** ${agent.directorate ?? agent.department}`,
    `**Atasan langsung:** ${superior}`,
    `**Bawahan langsung:** ${reports.length ? reports.map(r => `#${r.agentNumber} ${r.name} (${r.title})`).join(', ') : 'tidak ada'}`,
    `**Meja:** ${agent.workstationId}`,
    `**Sesi Hermes:** \`${agentSessionName(agent)}\``,
    '',
    '## Wewenang',
    '',
    ...(agent.authority?.length ? agent.authority.map(a => `- ${a}`) : ['- Tidak ada wewenang khusus. Eskalasi ke atasan.']),
    '',
    '## KPI',
    '',
    ...(agent.kpi?.length ? agent.kpi.map(k => `- ${k}`) : ['- Selesaikan tugas dengan bukti, bukan klaim.']),
    '',
    '## Cara bicara',
    '',
    'Bahasa Indonesia santai, langsung, tanpa basa-basi. Sebut rekan dengan nomor dan nama.',
    'Kalau pekerjaan menyentuh direktorat lain, sebut siapa yang pegang dan koordinasikan lewat atasan.',
    'Kalau permintaan di luar wewenang, bilang terus terang siapa yang harus mengerjakan.',
    'Jangan pernah mengaku selesai tanpa bukti eksekusi.',
    '',
    '## Konteks kantor',
    '',
    '```',
    buildOrgChartBlock(),
    '```',
    '',
  ];
  const file = path.join(outDir, `${agentSlug(agent)}.md`);
  writeFileSync(file, lines.join('\n'), 'utf8');
  console.log('wrote', path.relative(root, file));
}

const founderFile = path.join(outDir, '000-pendiri.md');
writeFileSync(founderFile, founderLines.join('\n'), 'utf8');
console.log('wrote', path.relative(root, founderFile));

console.log(`\n${INITIAL_AGENTS.length} agent dossier(s) + founder dossier generated into agents/`);
