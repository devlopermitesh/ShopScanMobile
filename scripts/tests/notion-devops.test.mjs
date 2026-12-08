import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_NOTION_VERSION, PROPERTY_TYPES, reportActivity } from '../notion-devops.mjs';

const sourceId = '12345678-abcd-4000-8000-123456789012';
const page = { object: 'page', id: '87654321-abcd-4000-8000-123456789012' };
const base = 'https://api.notion.com/v1';
const sourceUrl = `${base}/data_sources/${sourceId}`;
const runUrl = 'https://github.com/example/StoreScanMobile/actions/runs/12345';
const env = {
  NOTION_API_TOKEN: 'ntn_fixture',
  NOTION_DATA_SOURCE_ID: sourceId,
  GH_TOKEN: 'gh_fixture',
  GITHUB_REPOSITORY: 'example/StoreScanMobile',
  GITHUB_RUN_ID: '12345',
  GITHUB_RUN_ATTEMPT: '2',
  GITHUB_EVENT_NAME: 'push',
  GITHUB_WORKFLOW: 'CI',
  GITHUB_REF: 'refs/heads/main',
  GITHUB_SHA: 'a'.repeat(40),
  GITHUB_ACTOR: 'release-bot[bot]',
  GITHUB_SERVER_URL: 'https://github.com',
  REPORT_JOB: 'quality',
  REPORT_RESULT: 'success',
  REPORT_DEPLOY_SELECTED: 'false',
};
const releaseEnv = {
  ...env,
  GITHUB_EVENT_NAME: 'workflow_dispatch',
  GITHUB_WORKFLOW: 'Android release',
  REPORT_DEPLOY_SELECTED: 'true',
  REPORT_VERSION_NAME: '2.1.3-internal',
  REPORT_VERSION_CODE: '42',
  REPORT_ARTIFACT_URL: `${runUrl}/artifacts/99`,
};
const selectOptions = {
  Stage: ['CI', 'Build', 'Deploy'],
  Status: ['Success', 'Failure', 'Cancelled', 'Skipped', 'Unknown'],
  Mode: ['CI', 'Build Only', 'Build and Deploy'],
  Track: ['Internal'],
  'Release Status': ['Draft', 'Completed'],
};
const optionId = (property, option) => `fixture:${property}:${option}`;
const source = {
  object: 'data_source',
  id: sourceId,
  properties: Object.fromEntries(
    Object.entries(PROPERTY_TYPES).map(([property, type]) => [
      property,
      type === 'select'
        ? { type, select: { options: selectOptions[property].map(name => ({ name, id: optionId(property, name) })) } }
        : { type },
    ]),
  ),
};
const query = (...results) => ({ results, has_more: false });
const response = (json, status = 200, headers) =>
  new Response(JSON.stringify(json), { status, headers });

function mock(notions, job) {
  const writes = [];
  const delays = [];
  const calls = [];
  return {
    writes,
    delays,
    calls,
    async run(input = env) {
      return reportActivity(input, {
        wait: async delay => { delays.push(delay); },
        fetchImpl: async (url, options) => {
          calls.push({ url, options });
          if (url.startsWith('https://api.github.com/')) {
            assert.equal(url, 'https://api.github.com/repos/example/StoreScanMobile/actions/runs/12345/attempts/2/jobs?per_page=100');
            assert.equal(options.headers.Authorization, 'Bearer gh_fixture');
            assert.equal(options.headers['Notion-Version'], undefined);
            return response({ jobs: job ? [job] : [] });
          }
          assert.ok(url.startsWith(base));
          assert.equal(options.headers.Authorization, 'Bearer ntn_fixture');
          assert.equal(options.headers['Notion-Version'], input.NOTION_API_VERSION ?? DEFAULT_NOTION_VERSION);
          assert.equal(options.redirect, 'error');
          const step = notions.shift();
          assert.ok(step, 'Unexpected Notion request');
          const [method, target, result, status, headers] = step;
          assert.equal(options.method, method);
          assert.equal(url, target);
          if (url === `${base}/pages` || method === 'PATCH') {
            writes.push(JSON.parse(options.body));
          } else if (url.endsWith('/query')) {
            assert.deepEqual(JSON.parse(options.body).filter, {
              property: 'Record Key',
              rich_text: { equals: `example/storescanmobile:12345:2:${input.REPORT_JOB}` },
            });
          }
          if (result instanceof Error) throw result;
          return response(result, status, headers);
        },
      });
    },
  };
}

const getSource = ['GET', sourceUrl, source];
const lookup = data => ['POST', `${sourceUrl}/query`, data];
const create = ['POST', `${base}/pages`, page, 201];
const update = ['PATCH', `${base}/pages/${page.id}`, page];
const value = (properties, name) => properties[name]?.rich_text?.[0]?.text?.content;

test('creates one data-source row with the expected CI key, schema and timing', async () => {
  const client = mock([getSource, lookup(query()), create], {
    name: 'Quality checks',
    run_id: 12345,
    status: 'completed',
    conclusion: 'success',
    started_at: '2026-12-08T10:00:00Z',
    completed_at: '2026-12-08T10:02:13Z',
  });

  assert.equal(await client.run(), 'created');
  const [{ parent, properties }] = client.writes;
  assert.deepEqual(parent, { type: 'data_source_id', data_source_id: sourceId });
  assert.equal(properties.Name.title[0].text.content, 'CI Checks — main');
  assert.equal(value(properties, 'Record Key'), 'example/storescanmobile:12345:2:quality');
  assert.equal(properties.Status.select.id, optionId('Status', 'Success'));
  assert.equal(properties.Mode.select.id, optionId('Mode', 'CI'));
  assert.equal(properties['GitHub Logs'].url, runUrl);
  assert.equal(properties['Finished At'].date.start, '2026-12-08T10:02:13.000Z');
  assert.equal(properties['Duration Seconds'].number, 133);
  assert.equal(properties['Version Code'], undefined);
});

test('updates the unique matching row without creating another page', async () => {
  const client = mock([getSource, lookup(query(page)), update]);
  assert.equal(await client.run(), 'updated');
  assert.equal(client.writes.length, 1);
  assert.equal(client.writes[0].parent, undefined);
});

test('captures timing and validated version for the reusable Android quality gate', async () => {
  const client = mock([getSource, lookup(query()), create], {
    name: 'quality / Quality checks',
    run_id: 12345,
    status: 'completed',
    conclusion: 'success',
    started_at: '2026-12-08T10:00:00Z',
    completed_at: '2026-12-08T10:01:00Z',
  });
  await client.run({ ...releaseEnv, NOTION_API_VERSION: '2026-03-11' });
  const { properties } = client.writes[0];
  assert.equal(properties.Name.title[0].text.content, 'CI Checks — main');
  assert.equal(properties['Duration Seconds'].number, 60);
  assert.equal(value(properties, 'Version Name'), '2.1.3-internal');
  assert.equal(properties['Version Code'].number, 42);
});

test('flags existing duplicate rows without editing either record', async () => {
  const client = mock([getSource, lookup(query(page, page))]);
  await assert.rejects(client.run(), /Multiple Notion rows/);
  assert.equal(client.writes.length, 0);
});

for (const [jobKey, envForRun, jobName, stage, result, step, summary] of [
  ['quality', env, 'Quality checks', 'CI', 'failure', 'TypeScript check', 'TypeScript check failed.'],
  ['build', releaseEnv, 'Android build', 'Build', 'success', undefined, undefined],
  ['build', releaseEnv, 'Android build', 'Build', 'failure', 'Verify signature and bundle metadata', 'AAB verification failed.'],
  ['deploy', releaseEnv, 'Internal deployment', 'Deploy', 'failure', 'Upload the verified bundle to Internal Testing', 'Fastlane Internal Testing upload failed.'],
  ['build', releaseEnv, 'Android build', 'Build', 'cancelled', undefined, undefined],
]) {
  test(`records ${jobKey} ${result} using approved job data`, async () => {
    const client = mock([getSource, lookup(query()), create], {
      name: jobName,
      run_id: 12345,
      status: 'completed',
      conclusion: result,
      steps: step ? [{ name: step, conclusion: 'failure' }] : [],
    });
    await client.run({ ...envForRun, REPORT_JOB: jobKey, REPORT_RESULT: result });
    const { properties } = client.writes[0];
    assert.equal(properties.Stage.select.id, optionId('Stage', stage));
    const status = result[0].toUpperCase() + result.slice(1);
    assert.equal(properties.Status.select.id, optionId('Status', status));
    assert.equal(value(properties, 'Failure Summary'), summary);
    if (jobKey !== 'quality') {
      assert.equal(properties['Version Code'].number, 42);
      assert.equal(properties['Artifact Link'].url, `${runUrl}/artifacts/99`);
      assert.match(properties.Name.title[0].text.content, /v2\.1\.3-internal \(42\)$/);
    }
  });
}

for (const [raw, expected] of [['draft', 'Draft'], ['completed', 'Completed']]) {
  test(`records a successful Internal upload with ${expected} release status`, async () => {
    const client = mock([getSource, lookup(query()), create]);
    await client.run({ ...releaseEnv, REPORT_JOB: 'deploy', REPORT_RELEASE_STATUS: raw });
    const { properties } = client.writes[0];
    assert.equal(properties.Track.select.id, optionId('Track', 'Internal'));
    assert.equal(properties['Release Status'].select.id, optionId('Release Status', expected));
    assert.equal(properties.Status.select.id, optionId('Status', 'Success'));
    assert.equal(properties['Finished At'], undefined);
  });
}

test('records build-only deployment as skipped and omits an unobserved track and release status', async () => {
  const client = mock([getSource, lookup(query()), create]);
  await client.run({
    ...releaseEnv,
    REPORT_JOB: 'deploy',
    REPORT_RESULT: 'skipped',
    REPORT_DEPLOY_SELECTED: 'false',
    REPORT_RELEASE_STATUS: 'completed',
  });
  const { properties } = client.writes[0];
  assert.equal(properties.Mode.select.id, optionId('Mode', 'Build Only'));
  assert.equal(properties.Status.select.id, optionId('Status', 'Skipped'));
  assert.equal(properties['Release Status'], undefined);
  assert.equal(properties.Track, undefined);
});

test('skips missing configuration without HTTP requests', async () => {
  for (const name of ['NOTION_API_TOKEN', 'NOTION_DATA_SOURCE_ID']) {
    const client = mock([]);
    assert.equal(await client.run({ ...env, [name]: '' }), 'skipped');
    assert.equal(client.calls.length, 0);
  }
});

test('rejects invalid configuration and untrusted workflow results before requesting anything', async () => {
  for (const override of [
    { GITHUB_EVENT_NAME: 'pull_request' },
    { GITHUB_REF: 'refs/heads/topic' },
    { REPORT_RESULT: 'Approved' },
    { GITHUB_RUN_ATTEMPT: '-1' },
    { NOTION_DATA_SOURCE_ID: 'https://example.test' },
    { NOTION_API_VERSION: '2022-06-28' },
  ]) {
    const client = mock([]);
    await assert.rejects(client.run({ ...env, ...override }), /invalid/);
    assert.equal(client.calls.length, 0);
  }
});

test('rejects missing select options instead of mutating the database schema', async () => {
  const properties = { ...source.properties, Stage: { type: 'select', select: { options: [] } } };
  const client = mock([['GET', sourceUrl, { ...source, properties }]]);
  await assert.rejects(client.run(), /option is missing from Stage/);
  assert.equal(client.writes.length, 0);
});

test('omits invalid release values and foreign artifact URLs', async () => {
  const client = mock([getSource, lookup(query()), create]);
  await client.run({
    ...releaseEnv,
    REPORT_JOB: 'build',
    REPORT_VERSION_NAME: '2; unsafe',
    REPORT_VERSION_CODE: '2100000001',
    REPORT_ARTIFACT_URL: 'https://example.test/storescan.aab?token=fixture',
  });
  const { properties } = client.writes[0];
  assert.equal(properties['Version Name'], undefined);
  assert.equal(properties['Version Code'], undefined);
  assert.equal(properties['Artifact Link'], undefined);
});

test('reports permission denial without printing response details or retrying', async () => {
  const client = mock([['GET', sourceUrl, { message: 'private-details' }, 403]]);
  await assert.rejects(client.run(), error =>
    /denied the integration permission/.test(error.message) && !error.message.includes('private-details'),
  );
  assert.equal(client.delays.length, 0);
});

test('honors Retry-After and rechecks the key before retrying a rejected creation', async () => {
  const client = mock([
    getSource,
    lookup(query()),
    ['POST', `${base}/pages`, {}, 429, { 'Retry-After': '2' }],
    lookup(query(page)),
    update,
  ]);
  assert.equal(await client.run(), 'updated');
  assert.deepEqual(client.delays, [2000]);
});

test('retries temporary API errors on idempotent operations with a bound', async () => {
  const client = mock([
    ['GET', sourceUrl, {}, 503],
    ['GET', sourceUrl, {}, 503],
    getSource,
    lookup(query()),
    create,
  ]);
  assert.equal(await client.run(), 'created');
  assert.deepEqual(client.delays, [500, 1000]);

  const limited = mock([['GET', sourceUrl, {}, 429, { 'Retry-After': '60' }]]);
  await assert.rejects(limited.run(), /exceeds the reporting wait budget/);
  assert.deepEqual(limited.delays, []);
});

test('reconciles an ambiguous create against its record key without resubmitting POST', async () => {
  const client = mock([
    getSource,
    lookup(query()),
    ['POST', `${base}/pages`, new Error('simulated response timeout')],
    lookup(query(page)),
    update,
  ]);
  assert.equal(await client.run(), 'updated');
  assert.equal(client.calls.filter(call => call.url === `${base}/pages`).length, 1);
});

test('does not repeat an ambiguous POST when reconciliation finds no matching page', async () => {
  const client = mock([getSource, lookup(query()), ['POST', `${base}/pages`, {}, 503], lookup(query())]);
  await assert.rejects(client.run(), /creation could not be confirmed/);
  assert.equal(client.calls.filter(call => call.url === `${base}/pages`).length, 1);
});

test('serializes a fixed payload and excludes credential, notes and raw error text', async () => {
  const client = mock([getSource, lookup(query()), create], {
    name: 'Internal deployment',
    run_id: 12345,
    status: 'completed',
    conclusion: 'failure',
    steps: [{ name: 'Injected "logs" \\"secret-fixture\\"', conclusion: 'failure' }],
  });
  await client.run({
    ...releaseEnv,
    REPORT_JOB: 'deploy',
    REPORT_RESULT: 'failure',
    GOOGLE_PLAY_SERVICE_ACCOUNT_JSON: '{"private_key":"secret-fixture"}',
    ANDROID_KEYSTORE_PASSWORD: 'password-fixture',
    STORESCAN_RELEASE_NOTES: '"notes-fixture"',
    GITHUB_ACTOR: '"actor-fixture"\n',
  });
  const body = client.calls.find(call => call.url === `${base}/pages`).options.body;
  assert.equal(value(JSON.parse(body).properties, 'Failure Summary'), 'Internal deployment failed.');
  assert.doesNotMatch(body, /secret-fixture|password-fixture|notes-fixture|actor-fixture|ntn_fixture|gh_fixture/);
});
