const { Buffer } = require('node:buffer');
const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

const releaseVersion = {
  RELEASE_VERSION_NAME: '1.0.1-internal',
  RELEASE_VERSION_CODE: '2',
};

function validate(mode, env = {}) {
  return spawnSync('bash', ['scripts/validate-release-config.sh', mode], {
    encoding: 'utf8',
    env: { PATH: process.env.PATH, ...releaseVersion, ...env },
  });
}

test.each(['0', '01', '2100000001', '1.0', '1; echo invalid', '1\n'])(
  'rejects invalid Android version code %j',
  code => {
    const result = validate('version', { RELEASE_VERSION_CODE: code });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Invalid version_code');
  },
);

test.each(['../release', '-1', '1..2', '1/2', '1.0\n', '1.0 beta'])(
  'rejects unsafe version name %j',
  name => {
    const result = validate('version', { RELEASE_VERSION_NAME: name });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Invalid version_name');
  },
);

test('accepts the source version shape and the Play version code ceiling', () => {
  expect(validate('version').status).toBe(0);
  expect(
    validate('version', { RELEASE_VERSION_CODE: '2100000000' }).status,
  ).toBe(0);
});

test('requires all signing inputs with the expected local upload alias', () => {
  const fixture = {
    ANDROID_KEYSTORE_BASE64: 'placeholder',
    ANDROID_KEYSTORE_PASSWORD: 'fixture-store-password',
    ANDROID_KEY_PASSWORD: 'fixture-key-password',
    ANDROID_KEY_ALIAS: 'storescan-upload',
  };
  expect(validate('signing', fixture).status).toBe(0);
  for (const key of Object.keys(fixture)) {
    const result = validate('signing', { ...fixture, [key]: '' });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('android-signing secrets');
  }
  expect(validate('signing', { ...fixture, ANDROID_KEY_ALIAS: 'androiddebugkey' }).status).toBe(1);
});

const productionEnv = {
  APP_ENV: 'production',
  APP_DISTRIBUTION: 'play',
  WEB_SETUP_HANDOFF_ENABLED: 'false',
  CLERK_PUBLISHABLE_KEY: 'pk_live_fixture',
  API_BASE_URL: 'https://api.example.org/api/v1',
};

const clerkHost = 'storescan-fixture.clerk.accounts.dev';
const playInternalEnv = {
  ...productionEnv,
  APP_ENV: 'development',
  API_BASE_URL: 'https://dev-api.example.org/api/v1',
  CLERK_PUBLISHABLE_KEY: `pk_test_${Buffer.from(`${clerkHost}$`).toString('base64url')}`,
  CLERK_FRONTEND_API_URL: `https://${clerkHost}`,
};

function assignments(values) {
  return Object.keys(values).sort().map(key => `${key}=${values[key]}\n`).join('');
}

function runAppEnv(args, env = {}) {
  return spawnSync(process.execPath, ['--experimental-strip-types', 'scripts/app-env.mjs', ...args], {
    encoding: 'utf8',
    env: { PATH: process.env.PATH, ...env },
  });
}

test('validates the selected Play file and blocks invalid configuration and overrides', () => {
  const directory = mkdtempSync(join(tmpdir(), 'storescan-env-fixture-'));
  const path = join(directory, '.env.production');
  const check = (config, overrides = {}) => {
    writeFileSync(path, assignments(config));
    return runAppEnv(['check', 'play'], { ENVFILE: path, ...overrides });
  };
  try {
    expect(validate('play', { ENVFILE: path }).status).toBe(1);
    const valid = check(productionEnv);
    expect(valid.status).toBe(0);
    expect(validate('play', { ENVFILE: path }).status).toBe(0);
    expect(valid.stdout).toContain('production, play, live Clerk');
    expect(valid.stdout).not.toContain(productionEnv.CLERK_PUBLISHABLE_KEY);
    expect(valid.stdout).not.toContain(productionEnv.API_BASE_URL);
    for (const override of [
      { APP_DISTRIBUTION: 'internal' },
      { WEB_SETUP_HANDOFF_ENABLED: 'true' },
      { CLERK_PUBLISHABLE_KEY: '' },
      { API_BASE_URL: 'https://sample.trycloudflare.com/api/v1' },
      { API_BASE_URL: 'https://api.example.org/api/v1/api/v1' },
      { CLERK_SECRET_KEY: 'sk_live_fixture' },
    ]) {
      expect(check({ ...productionEnv, ...override }).status).toBe(1);
    }
    const overridden = check(productionEnv, { CLERK_PUBLISHABLE_KEY: 'pk_live_other_fixture' });
    expect(overridden.status).toBe(1);
    expect(overridden.stderr).toContain('conflicting shell setting for CLERK_PUBLISHABLE_KEY');
    expect(overridden.stderr).not.toContain('pk_live_other_fixture');

    writeFileSync(path, `${assignments(productionEnv)}APP_ENV=production\n`);
    expect(runAppEnv(['check', 'play'], { ENVFILE: path }).stderr).toContain('Duplicate APP_ENV');
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test('writes only allowlisted CI values and checks the Android-parsed configuration against the file', () => {
  const directory = mkdtempSync(join(tmpdir(), 'storescan-ci-env-fixture-'));
  const path = join(directory, '.env.play-internal');
  try {
    const write = () => runAppEnv(['write-play-internal', path], {
      ...playInternalEnv,
      APP_ENV: 'production',
      APP_DISTRIBUTION: 'internal',
      WEB_SETUP_HANDOFF_ENABLED: 'true',
      ANDROID_KEY_PASSWORD: 'private-signing-password-fixture',
      CLERK_SECRET_KEY: 'sk_live_fixture',
      GOOGLE_PLAY_SERVICE_ACCOUNT_JSON: 'private-service-account-fixture',
    });
    for (const override of [
      { API_BASE_URL: '' },
      { CLERK_PUBLISHABLE_KEY: '' },
      { CLERK_PUBLISHABLE_KEY: productionEnv.CLERK_PUBLISHABLE_KEY },
      { CLERK_FRONTEND_API_URL: '' },
      { CLERK_FRONTEND_API_URL: 'https://another.clerk.accounts.dev' },
      { WEB_APP_URL: 'https://example.org\nEXTRA=fixture' },
    ]) {
      expect(runAppEnv(['write-play-internal', path], { ...playInternalEnv, ...override }).status).toBe(1);
    }
    expect(write().status).toBe(0);
    const generated = readFileSync(path, 'utf8').trim().split('\n').sort().join('\n') + '\n';
    expect(generated).toBe(assignments(playInternalEnv));
    expect(write().status).toBe(1);
    const validation = validate('play-internal', { ENVFILE: path });
    expect(validation.status).toBe(0);
    expect(validation.stdout).toContain('development, play, test Clerk, website setup disabled');
    expect(validation.stdout).not.toContain(playInternalEnv.CLERK_FRONTEND_API_URL);
    expect(validation.stdout).not.toContain(playInternalEnv.CLERK_PUBLISHABLE_KEY);
    expect(validate('play', { ENVFILE: path }).status).toBe(1);
    const digest = createHash('sha256').update(generated).digest('hex');
    expect(runAppEnv(['check-android', path, digest]).status).toBe(0);
    expect(runAppEnv(['check-android', path, '0'.repeat(64)]).stderr).toContain('Android parsed different values');
    writeFileSync(path, assignments(productionEnv));
    expect(validate('play-internal', { ENVFILE: path }).stderr).toContain('APP_ENV must be development');
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test('writes a production Play file only with production settings and a live Clerk key', () => {
  const directory = mkdtempSync(join(tmpdir(), 'storescan-production-env-fixture-'));
  const path = join(directory, '.env.production');
  const write = env => runAppEnv(['write-play', path], env);

  try {
    const testKey = write({
      ...productionEnv,
      CLERK_PUBLISHABLE_KEY: playInternalEnv.CLERK_PUBLISHABLE_KEY,
    });
    expect(testKey.status).toBe(1);
    expect(testKey.stderr).toContain('must be a live Clerk publishable key');
    expect(testKey.stderr).not.toContain(playInternalEnv.CLERK_PUBLISHABLE_KEY);
    const tunnel = write({
      ...productionEnv,
      API_BASE_URL: 'https://sample.trycloudflare.com/api/v1',
    });
    expect(tunnel.status).toBe(1);

    expect(write({
      ...productionEnv,
      APP_ENV: 'development',
      APP_DISTRIBUTION: 'internal',
      WEB_SETUP_HANDOFF_ENABLED: 'true',
      CLERK_FRONTEND_API_URL: playInternalEnv.CLERK_FRONTEND_API_URL,
    }).status).toBe(0);
    const generated = readFileSync(path, 'utf8').trim().split('\n').sort().join('\n') + '\n';
    expect(generated).toBe(assignments(productionEnv));
    expect(write(productionEnv).status).toBe(1);
    expect(validate('play', { ENVFILE: path }).status).toBe(0);
    expect(validate('play-internal', { ENVFILE: path }).status).toBe(1);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test.each([
  ['internal', 'development', 'production'],
  ['production', 'production', 'internal'],
])('verifies the %s artifact profile and rejects tampering or symlinks', (profile, appEnv, otherProfile) => {
  const directory = mkdtempSync(join(tmpdir(), 'storescan-release-fixture-'));
  const filename = 'storescan-android-1.0.1-internal-2.aab';
  const path = join(directory, filename);
  const commit = 'f'.repeat(40);
  const fixture = 'test-only placeholder bytes';
  const digest = createHash('sha256').update(fixture).digest('hex');

  const verify = (expectedProfile = profile) =>
    spawnSync('bash', ['scripts/verify-release-artifact.sh', 'check', directory], {
      encoding: 'utf8',
      env: {
        ...process.env,
        ...releaseVersion,
        RELEASE_BUILD_PROFILE: expectedProfile,
        RELEASE_EXPECTED_SHA256: digest,
        GITHUB_SHA: commit,
        GITHUB_RUN_ID: '42',
      },
    });

  try {
    writeFileSync(path, fixture);
    writeFileSync(path + '.sha256', `${digest}  ${filename}\n`);
    writeFileSync(join(directory, 'release-manifest.json'), JSON.stringify({
      packageId: 'com.storescanmobile',
      versionName: releaseVersion.RELEASE_VERSION_NAME,
      versionCode: 2,
      commit,
      runId: '42',
      distribution: 'play',
      appEnv,
      artifact: filename,
      sha256: digest,
    }));
    expect(verify().status).toBe(0);
    expect(verify(otherProfile).stderr).toContain('manifest does not match');
    expect(verify('unknown').stderr).toContain('RELEASE_BUILD_PROFILE');
    writeFileSync(path + '.sha256', `${digest}  ../${filename}\n`);
    expect(verify().stderr).toContain('checksum file');
    writeFileSync(path + '.sha256', `${digest}  ${filename}\n`);
    writeFileSync(path, 'tampered');
    expect(verify().stderr).toContain('AAB checksum');
    rmSync(path);
    writeFileSync(join(directory, 'fixture'), fixture);
    symlinkSync(join(directory, 'fixture'), path);
    expect(verify().stderr).toContain('unsafe');
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test('defaults to the internal profile and uses a separate configuration for each profile', () => {
  const release = readFileSync('.github/workflows/android-release.yml', 'utf8');
  expect(release).toMatch(
    /build_profile:\n\s+description: [^\n]+\n\s+required: true\n\s+default: internal\n\s+type: choice\n\s+options:\n\s+- internal\n\s+- production/,
  );
  expect(release).toContain('RELEASE_BUILD_PROFILE: ${{ inputs.build_profile }}');
  const internal = release.match(/- name: Prepare and validate internal app configuration\n([\s\S]*?)\n {6}- /)?.[1];
  const production = release.match(/- name: Prepare and validate production app configuration\n([\s\S]*?)\n {6}- /)?.[1];

  expect(internal).toContain("if: inputs.build_profile == 'internal'");
  expect(internal).toContain('API_BASE_URL: ${{ vars.INTERNAL_API_BASE_URL }}');
  expect(internal).toContain('CLERK_PUBLISHABLE_KEY: ${{ vars.INTERNAL_CLERK_PUBLISHABLE_KEY }}');
  expect(internal).toContain('CLERK_FRONTEND_API_URL: ${{ vars.INTERNAL_CLERK_FRONTEND_API_URL }}');
  expect(internal).toContain('scripts/app-env.mjs write-play-internal "$ENVFILE"');
  expect(internal).toContain('bash scripts/validate-release-config.sh play-internal');
  expect(internal).not.toContain('vars.CLERK_PUBLISHABLE_KEY');

  expect(production).toContain("if: inputs.build_profile == 'production'");
  expect(production).toContain('API_BASE_URL: ${{ vars.API_BASE_URL }}');
  expect(production).toContain('CLERK_PUBLISHABLE_KEY: ${{ vars.CLERK_PUBLISHABLE_KEY }}');
  expect(production).not.toContain('vars.INTERNAL_');
  expect(production).toContain('scripts/app-env.mjs write-play "$ENVFILE"');
  expect(production).toMatch(/bash scripts\/validate-release-config\.sh play\n?$/);
});

test('build-only is the default for either profile and the sole deployment target is Internal Testing', () => {
  const release = readFileSync('.github/workflows/android-release.yml', 'utf8');
  expect(release).toMatch(/deploy_to_internal_testing:\n\s+description: [^\n]+\n\s+required: true\n\s+default: false\n\s+type: boolean/);
  expect(release).toContain('$GITHUB_REF" != refs/heads/main');
  const build = release.match(/^ {2}build:\n([\s\S]*?)^ {4}runs-on:/m)?.[1];
  const deploy = release.match(/^ {2}deploy:\n([\s\S]*?)^ {4}runs-on:/m)?.[1];
  const manualMain = "github.event_name == 'workflow_dispatch' && github.ref == 'refs/heads/main'";

  expect(build).toContain('needs: [validate, quality]');
  expect(build).toContain('if: ${{ ' + manualMain + ' }}');
  expect(deploy).toContain('needs: [validate, quality, build]');
  expect(deploy?.replace(/\s+/g, ' ')).toContain(
    'if: >- ${{ ' + manualMain + ' && inputs.deploy_to_internal_testing }}',
  );
  expect(release.match(/:app:bundleRelease/g)).toHaveLength(1);
  expect(release.match(/bundle exec fastlane android \w+/g)).toEqual(['bundle exec fastlane android deploy_internal']);
  expect(readFileSync('android/fastlane/Fastfile', 'utf8').match(/^\s+track: .+,$/gm)?.map(line => line.trim())).toEqual(['track: "internal",']);
  expect(release).toContain('artifact-ids: ${{ needs.build.outputs.artifact_id }}');
  expect(release).toContain('RELEASE_EXPECTED_SHA256: ${{ needs.build.outputs.sha256 }}');
  expect(release).toMatch(/environment: google-play-internal[\s\S]+?secrets.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON/);
});

test('Notion reporting is isolated from CI checks and release credentials', () => {
  const ci = readFileSync('.github/workflows/ci.yml', 'utf8');
  const release = readFileSync('.github/workflows/android-release.yml', 'utf8');
  const reporter = readFileSync('.github/workflows/report-notion.yml', 'utf8');
  expect(ci).toMatch(/report-quality:[\s\S]+?github.event_name == 'push'/);
  expect(ci).not.toContain('pull_request_target');
  expect(reporter).toContain("github.ref == 'refs/heads/main'");
  expect(reporter).toMatch(/NOTION_API_TOKEN:\n\s+required: false/);
  expect(reporter).toContain('continue-on-error: true');
  expect(reporter).not.toMatch(/ANDROID_KEYSTORE|GOOGLE_PLAY_SERVICE_ACCOUNT_JSON/);
  expect(release).toMatch(/report-deploy:[\s\S]+?result: \$\{\{ needs.deploy.result \}\}/);
});
