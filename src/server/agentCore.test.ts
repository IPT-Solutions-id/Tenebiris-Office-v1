import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {RuntimeStore, type AgentDefinition} from './runtimeStore';

const primaryAgent: AgentDefinition = {
  id: 'agent_pa_fathur', name: 'Pa Fathur', agentNumber: '001', department: 'Central Command',
  soul: {name: 'Strategic Commander', version: 1, principles: ['Verify before reporting'], communicationStyle: 'Direct Indonesian'},
  role: {id: 'chief-ai-orchestrator', name: 'Chief AI Orchestrator', version: 1, mission: 'Coordinate the Tenebiris workforce.', responsibilities: ['Orchestrate agents'], jobTypes: ['orchestration'], requiredOutput: ['execution report'], successCriteria: ['verified result'], boundaries: ['approval-gated deploys']},
  skills: [{id: 'orchestration', name: 'Orchestration', proficiency: 'Expert'}],
  approvalPolicy: {default: 'ask', rules: ['production-deploy']},
  learningPolicy: {enabled: true, allowedSources: ['task-results'], requiresApproval: true, retention: 'agent'},
  modelBinding: {providerId: 'tenebiris9', primaryModelId: 'cx/gpt-5.6-sol[1m]', fallbackModelIds: []},
  toolPolicy: {allowed: ['files', 'terminal', 'browser'], denied: [], approvalRequired: ['production-deploy']},
  memoryPolicy: {profile: 'read-write', project: 'read-write', agent: 'read-write', task: 'read-write'},
  profile: 'tenebiris', sessionName: 'pa-fathur-main', workspace: '/opt/data/Tenebiris Office', status: 'READY',
};

test('agent definition persists all core policies', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'agent-core-'));
  const store = new RuntimeStore(path.join(dir, 'runtime.sqlite'));
  store.upsertAgent(primaryAgent);
  assert.deepEqual(store.getAgent(primaryAgent.id), primaryAgent);
  assert.deepEqual(store.listAgents(), [primaryAgent]);
  store.close();
});

test('agent update versions soul, role, model, tools, and memory atomically', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'agent-core-'));
  const store = new RuntimeStore(path.join(dir, 'runtime.sqlite'));
  store.upsertAgent(primaryAgent);
  const changed = {...primaryAgent, soul: {...primaryAgent.soul, version: 2}, modelBinding: {...primaryAgent.modelBinding, primaryModelId: 'Dahonoai/dahono/claude-opus-5'}};
  store.upsertAgent(changed);
  const saved = store.getAgent(primaryAgent.id);
  assert.equal(saved?.soul.version, 2);
  assert.equal(saved?.role.version, 1);
  assert.equal(store.listDefinitionVersions(primaryAgent.id).length, 2);
  const run = store.createTaskRun({id: 'run_1', agentId: primaryAgent.id, sessionId: primaryAgent.sessionName, taskTitle: 'Audit', definition: saved!});
  assert.equal(run?.soulVersion, 2);
  assert.equal(run?.roleVersion, 1);
  assert.equal(run?.definition.modelBinding.primaryModelId, 'Dahonoai/dahono/claude-opus-5');
  store.close();
});

test('persists session variants, memory scopes, skill states, learning runs, and run audits', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'agent-runtime-'));
  const store = new RuntimeStore(path.join(dir, 'runtime.sqlite'));
  store.upsertAgent(primaryAgent);
  store.ensureSessionVariant({agentId: primaryAgent.id, profile: 'tenebiris', name: 'mr-sunan-council', kind: 'council', parentSession: primaryAgent.sessionName});
  assert.equal(store.listSessionVariants(primaryAgent.id).length, 1);
  store.setMemoryPolicy(primaryAgent.id, {profile: 'read', project: 'read-write', agent: 'read-write', task: 'read-write', session: 'read-write'});
  assert.equal(store.getMemoryPolicy(primaryAgent.id)?.profile, 'read');
  store.setAgentSkill(primaryAgent.id, {id: 'research', name: 'Research', state: 'assigned', source: 'profile'});
  assert.equal(store.listAgentSkills(primaryAgent.id)[0].state, 'assigned');
  const learning = store.createLearningRun({id: 'learn_1', agentId: primaryAgent.id, gap: 'Missing research skill', stage: 'gap_detected', requiresApproval: true});
  assert.equal(learning?.stage, 'gap_detected');
  const audit = store.addRunAudit({runId: 'run_audit_1', agentId: primaryAgent.id, sessionId: primaryAgent.sessionName, requestedModel: 'primary', resolvedModel: 'fallback', fallbackUsed: true, fallbackReason: 'primary unavailable', latencyMs: 42, inputTokens: 10, outputTokens: 20, estimatedCost: 0.01});
  assert.equal(store.getRunAudit(audit.runId)?.fallbackUsed, true);
  store.close();
});

test('agent definition contains complete creation policy sections', async () => {
  assert.ok(primaryAgent.skills.length > 0);
  assert.equal(primaryAgent.role.jobTypes[0], 'orchestration');
  assert.ok(primaryAgent.role.requiredOutput.length > 0);
  assert.ok(primaryAgent.role.successCriteria.length > 0);
  assert.ok(primaryAgent.role.boundaries.length > 0);
  assert.equal(primaryAgent.approvalPolicy.default, 'ask');
  assert.equal(primaryAgent.learningPolicy.enabled, true);
});
