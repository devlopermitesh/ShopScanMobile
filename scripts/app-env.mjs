import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { publicEnvKeys, resolveEnvConfig } from '../src/config/env.schema.ts';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const allowed = new Set(publicEnvKeys);
const safeValue = /^[A-Za-z0-9._~:/@+=-]*$/;
const assignment =
  /^(?:export[ \t]+)?([A-Z][A-Z0-9_]*)[ \t]*=[ \t]*(?:"([^"\r\n]*)"|'([^'\r\n]*)'|([^'"\s]*))[ \t]*$/;

function fail(message) {
  console.error(message);
  process.exit(1);
}

function validateValues(build, expected) {
  for (const key of publicEnvKeys) {
    const value = build[key];
    if (value !== undefined && (!safeValue.test(value) || /\s/.test(value))) {
      fail(`${key} must be a single public configuration value.`);
    }
  }
  const { config, errors, optionalErrors } = resolveEnvConfig(build);
  const issues = [...errors, ...optionalErrors];
  if (expected) {
    const distribution = expected === 'internal' ? 'internal' : 'play';
    const appEnv = expected === 'play-internal' ? 'development' : 'production';
    if (build.APP_DISTRIBUTION !== distribution) {
      issues.push(`APP_DISTRIBUTION must be ${distribution} for this build.`);
    }
    if (distribution === 'play' && build.APP_ENV !== appEnv) {
      issues.push(`APP_ENV must be ${appEnv} for this build.`);
    }
  }
  if (issues.length) fail(issues.join('\n'));
  return config;
}

function readEnvFile(name) {
  if (!name || /[$\r\n]/.test(name))
    fail('Select an explicit ENVFILE path or use the default .env.');
  let content;
  try {
    content = readFileSync(resolve(projectRoot, name), 'utf8');
  } catch {
    fail(
      'The selected environment file could not be read. Check ENVFILE and file permissions.',
    );
  }

  const build = {};
  for (const [index, line] of content.split(/\r?\n/).entries()) {
    if (/^\s*(?:#.*)?$/.test(line)) continue;
    const match = assignment.exec(line);
    if (!match)
      fail(`Invalid assignment on environment file line ${index + 1}.`);
    const [, key, doubleQuoted, singleQuoted, unquoted] = match;
    if (!allowed.has(key))
      fail(
        `Unexpected configuration key on environment file line ${
          index + 1
        }. Use .env.example as the allowlist.`,
      );
    if (Object.hasOwn(build, key))
      fail(`Duplicate ${key} in the environment file.`);
    build[key] = doubleQuoted ?? singleQuoted ?? unquoted;
  }
  return build;
}

function checkFile(name, expected, androidHash) {
  const build = readEnvFile(name);
  for (const key of publicEnvKeys) {
    if (
      Object.hasOwn(process.env, key) &&
      process.env[key] !== (build[key] ?? '')
    ) {
      fail(
        `Remove the conflicting shell setting for ${key}. ENVFILE selects the app configuration.`,
      );
    }
  }
  const config = validateValues(build, expected);
  if (androidHash) {
    const assignments = Object.keys(build)
      .sort()
      .map(key => `${key}=${build[key]}\n`)
      .join('');
    const fileHash = createHash('sha256').update(assignments).digest('hex');
    if (fileHash !== androidHash) {
      fail(
        'Android parsed different values from the selected environment file. Check its format and ENVFILE selection.',
      );
    }
  }
  const handoff =
    config.webSetupHandoffEnabled &&
    config.webAppUrl &&
    config.webWorkspaceSetupPath;
  console.log(
    `StoreScan configuration verified (${config.appEnv}, ${
      config.distribution
    }, ${
      config.appEnv === 'production' ? 'live' : 'test'
    } Clerk, website setup ${handoff ? 'enabled' : 'disabled'}).`,
  );
}

function writePlayFile(name, expected) {
  const internal = expected === 'play-internal';
  const build = {
    APP_ENV: internal ? 'development' : 'production',
    APP_DISTRIBUTION: 'play',
    WEB_SETUP_HANDOFF_ENABLED: 'false',
  };
  for (const key of [
    'API_BASE_URL',
    'CLERK_PUBLISHABLE_KEY',
    ...(internal ? ['CLERK_FRONTEND_API_URL'] : []),
    'WEB_APP_URL',
    'SETTINGS_SUPPORT_URL',
    'SETTINGS_PRIVACY_URL',
    'SETTINGS_TERMS_URL',
  ]) {
    const value = process.env[key];
    if (value) build[key] = value;
  }
  validateValues(build, expected);
  const content = Object.entries(build)
    .map(([key, value]) => `${key}=${value}\n`)
    .join('');
  try {
    writeFileSync(resolve(projectRoot, name), content, {
      flag: 'wx',
      mode: 0o600,
    });
  } catch {
    fail(
      internal
        ? 'Could not create a new Play Internal Testing environment file.'
        : 'Could not create a new production environment file.',
    );
  }
}

const [command, argument, digest] = process.argv.slice(2);
if (
  (command === 'write-play' || command === 'write-play-internal') &&
  argument &&
  !digest
) {
  writePlayFile(
    argument,
    command === 'write-play-internal' ? 'play-internal' : 'play',
  );
} else if (
  command === 'check' &&
  [undefined, 'internal', 'play', 'play-internal'].includes(argument) &&
  !digest
) {
  checkFile(process.env.ENVFILE ?? '.env', argument);
} else if (
  command === 'check-android' &&
  argument &&
  /^[a-f0-9]{64}$/.test(digest ?? '')
) {
  checkFile(argument, undefined, digest);
} else {
  fail(
    'Usage: app-env.mjs check [internal|play|play-internal] or app-env.mjs write-play|write-play-internal <new-file>',
  );
}
