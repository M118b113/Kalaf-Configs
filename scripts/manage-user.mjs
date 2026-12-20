import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const ROOT = process.cwd();
const USERS_PATH = resolve(ROOT, 'users.json');
const USER_ID_PATTERN = /^KLF-(?:[0-9A-F]{4}-){3}[0-9A-F]{4}$/;
const ALLOWED_ACTIONS = new Set(['activate', 'deactivate', 'ban', 'remove']);

function requiredEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error('Missing required input: ' + name);
  return value;
}

async function main() {
  const userId = requiredEnv('USER_ID').toUpperCase();
  const action = requiredEnv('ACTION').toLowerCase();
  const actor = requiredEnv('ACTOR');
  const note = (process.env.NOTE ?? '').trim();

  if (!USER_ID_PATTERN.test(userId)) {
    throw new Error('Invalid user ID format. Expected KLF-XXXX-XXXX-XXXX-XXXX.');
  }
  if (!ALLOWED_ACTIONS.has(action)) {
    throw new Error('Unsupported action. Use activate, deactivate, ban, or remove.');
  }
  if (note.length > 120) {
    throw new Error('Note must be 120 characters or fewer. Do not enter personal information.');
  }

  let parsed;
  try {
    parsed = JSON.parse(await readFile(USERS_PATH, 'utf8'));
  } catch (error) {
    throw new Error('Could not read users.json: ' + (error instanceof Error ? error.message : String(error)));
  }

  if (!parsed || parsed.schema_version !== 1 || !Array.isArray(parsed.users)) {
    throw new Error('users.json has an unsupported or invalid structure; no changes were made.');
  }

  const users = parsed.users;
  const index = users.findIndex((entry) => entry?.user_id === userId);
  const now = new Date().toISOString();

  if (action === 'remove') {
    if (index >= 0) throw new Error('This user ID does not exist in users.json.');
    users.splice(index, 1);
  } else {
    const status = action === 'activate' ? 'active' : action === 'deactivate' ? 'inactive' : 'banned';
    const previous = index >= 0 ? users[index] : null;
    const record = {
      user_id: userId,
      status,
      created_at: previous?.created_at ?? now,
      updated_at: now,
      updated_by: actor,
    };

    if (note) record.note = note;
    else if (previous?.note) record.note = previous.note;

    if (index >= 0) users[index] = record;
    else users.push(record);
  }

  users.sort((a, b) => a.user_id.localeCompare(b.user_id));
  parsed.updated_at = now;
  parsed.users = users;
  await writeFile(USERS_PATH, JSON.stringify(parsed, null, 2) + '\n', 'utf8');

  const result = action === 'remove'
    ? 'removed'
    : action === 'activate'
      ? 'activated'
      : action === 'deactivate'
        ? 'deactivated'
        : 'banned';

  console.log('User ' + userId + ' was ' + result + '. Total records: ' + users.length + '.');
}

main().catch((error) => {
  console.error('manage-user: ' + (error instanceof Error ? error.message : String(error)));
  process.exitCode = 1;
});
