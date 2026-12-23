import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildAgentDefinition,
  buildAgentPrompt,
  buildOrgChartBlock,
  buildRoster,
  directReports,
  getRosterAgent,
  agentSessionName,
} from './agentRoster';
import {INITIAL_AGENTS, PRIMARY_AGENT, FOUNDERS} from '../data/initialState';

const config = {
  profile: 'tenebiris',
  providerId: 'tenebiris9',
  defaultModel: 'anthropic/claude-test',
  workspace: '/tmp/tenebiris',
};

test('roster covers every seeded agent exactly once', () => {
  const roster = buildRoster(config);
  assert.equal(roster.length, INITIAL_AGENTS.length);
  const ids = new Set(roster.map(definition => definition.id));
  assert.equal(ids.size, roster.length);
  for (const agent of INITIAL_AGENTS) {
    assert.ok(ids.has(agent.id), `missing definition for ${agent.name}`);
  }
});

test('every agent has a unique session name and a seat', () => {
  const sessions = INITIAL_AGENTS.map(agentSessionName);
  assert.equal(new Set(sessions).size, sessions.length);
  const seats = INITIAL_AGENTS.map(agent => agent.workstationId);
  assert.equal(new Set(seats).size, seats.length);
  for (const seat of seats) assert.match(seat, /^ws_/);
});

test('chain of command resolves to a known superior for every non-primary agent', () => {
  for (const agent of INITIAL_AGENTS) {
    if (agent.isPrimary) {
      assert.equal(agent.reportsTo, 'pendiri');
      continue;
    }
    const superior = getRosterAgent(agent.reportsTo ?? '');
    assert.ok(superior, `${agent.name} reports to unknown id ${agent.reportsTo}`);
    assert.ok(agent.reportsToName, `${agent.name} is missing reportsToName`);
    assert.notEqual(superior.id, agent.id);
  }
});

test('Jhoni is the Asisten Direktur reporting to the Direktur Utama', () => {
  const jhoni = INITIAL_AGENTS.find(agent => agent.agentNumber === '011');
  assert.ok(jhoni);
  assert.equal(jhoni.name, 'Jhoni');
  assert.equal(jhoni.title, 'Asisten Direktur Utama');
  assert.equal(jhoni.grade, 'ESELON_I_B');
  assert.equal(jhoni.reportsTo, PRIMARY_AGENT.id);
  const reports = directReports(jhoni.id).map(agent => agent.name).sort();
  assert.deepEqual(reports, ['Ajoy', 'Oya']);
});

test('persona prompt states identity, superior, subordinates and the org chart', () => {
  const jhoni = INITIAL_AGENTS.find(agent => agent.agentNumber === '011')!;
  const prompt = buildAgentPrompt(jhoni, 'tolong rangkum progres hari ini');
  assert.match(prompt, /KAMU ADALAH: Jhoni \(#011\)/);
  assert.match(prompt, /ATASAN LANGSUNG: Pa Fathur \(Dirut\)/);
  assert.match(prompt, /BAWAHAN LANGSUNG: .*Ajoy/);
  assert.match(prompt, /WEWENANG/);
  assert.match(prompt, /KPI/);
  assert.match(prompt, /STRUKTUR KANTOR/);
  assert.match(prompt, /PERMINTAAN:\ntolong rangkum progres hari ini$/);
});

test('org chart block lists all 11 agents plus the founders', () => {
  const block = buildOrgChartBlock();
  for (const agent of INITIAL_AGENTS) {
    assert.ok(block.includes(`#${agent.agentNumber} ${agent.name}`), `org chart missing ${agent.name}`);
  }
  for (const founder of FOUNDERS) {
    assert.ok(block.includes(`PENDIRI ${founder.name}`), `org chart missing founder ${founder.name}`);
    assert.ok(block.includes(founder.title));
  }
  assert.match(block, /manusia, pemilik; bukan agen/);
});

test('founders are not agents: no session, no seat, not in the roster', () => {
  assert.equal(FOUNDERS.length, 2);
  const agentIds = new Set(INITIAL_AGENTS.map(agent => agent.id));
  const agentNames = new Set(INITIAL_AGENTS.map(agent => agent.name));
  for (const founder of FOUNDERS) {
    assert.ok(!agentIds.has(founder.id), `${founder.name} must not be an agent id`);
    assert.ok(!agentNames.has(founder.name), `${founder.name} must not appear as an agent`);
    assert.ok(founder.responsibility.length > 0);
    assert.ok(!('sessionName' in founder));
  }
  // The Direktur Utama reports to the founders, not to another agent.
  assert.equal(PRIMARY_AGENT.reportsTo, 'pendiri');
});

test('agent definitions carry soul, role, policy and the shared memory scope', () => {
  for (const agent of INITIAL_AGENTS) {
    const definition = buildAgentDefinition(agent, config);
    assert.equal(definition.id, agent.id);
    assert.equal(definition.agentNumber, agent.agentNumber);
    assert.equal(definition.role.name, agent.title);
    assert.ok(definition.soul.principles.length > 0);
    assert.equal(definition.profile, config.profile);
    assert.equal(definition.sessionName, agentSessionName(agent));
    assert.equal(definition.memoryPolicy.agent, 'read-write');
    assert.equal(definition.memoryPolicy.project, 'read-write');
    assert.equal(definition.status, 'READY');
  }
});
