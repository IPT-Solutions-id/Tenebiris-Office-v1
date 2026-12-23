type BuildSessionArgsOptions = {
  profile: string;
  sessionName: string;
  prompt: string;
  skills?: string[];
};

/**
 * Continue (or create) a named session.
 *
 * No `-m` here on purpose. Hermes rejects a model override on an existing
 * session: "Resume retains gateway session policy; creation overrides are
 * unsupported on resume." A server cannot know whether a named session already
 * exists in Hermes' own store, so the only safe call is to never send `-m` and
 * let Hermes restore the model recorded in the session (falling back to the
 * profile default on first creation). Use `buildOneshotArgs` when a per-call
 * model override is genuinely required.
 */
export const buildSessionArgs = ({
  profile,
  sessionName,
  prompt,
  skills = [],
}: BuildSessionArgsOptions) => {
  const args = [
    '-p', profile,
    'chat', '-q', prompt, '-Q',
    '--continue', sessionName,
    '--create-if-missing',
    '--source', 'tenebiris-office',
  ];
  if (skills.length) args.push('-s', skills.join(','));
  return args;
};

type BuildOneshotArgsOptions = {
  profile: string;
  prompt: string;
  model?: string;
  skills?: string[];
};

/** Stateless single query. A model override is allowed because nothing resumes. */
export const buildOneshotArgs = ({profile, prompt, model, skills = []}: BuildOneshotArgsOptions) => {
  const args = ['-p', profile, 'chat', '-q', prompt, '--oneshot', '-Q', '--source', 'tenebiris-office'];
  if (model) args.push('-m', model);
  if (skills.length) args.push('-s', skills.join(','));
  return args;
};
