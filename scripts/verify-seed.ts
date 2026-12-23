import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createProductionApp} from '../src/server/createApp';
import {RuntimeStore} from '../src/server/runtimeStore';

const runtimeDir = await mkdtemp(path.join(tmpdir(), 'tenebiris-seed-'));
const store = new RuntimeStore(path.join(runtimeDir, 'runtime.sqlite'));
const distDir = await mkdtemp(path.join(tmpdir(), 'tenebiris-dist-'));

createProductionApp({
  distDir,
  runtimeStore: store,
  runtimeConfig: {
    profile: 'tenebiris', providerId: 'tenebiris9', providerName: '9Router',
    baseUrl: 'https://router.example/v1', apiKey: 'test', defaultModel: 'anthropic/claude-test',
  },
  runHermesCommand: async () => 'OK',
  syncModels: async () => ({status: 'connected' as const, count: 0, models: []}),
});

const agents = store.listAgents();
console.log('SEEDED AGENTS:', agents.length);
for (const a of agents) {
  console.log(`  #${a.agentNumber} ${a.name.padEnd(12)} | ${a.role.name.padEnd(45)} | session=${a.sessionName}`);
}
const sessions = agents.map(a => store.ensureSession({agentId: a.id, profile: a.profile, name: a.sessionName}));
console.log('SESSIONS:', sessions.length, sessions.map(s => s.name).join(', '));
store.close();
