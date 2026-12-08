import { pathToFileURL } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

export const DEFAULT_NOTION_VERSION = '2026-12-01';
const supportedVersions = new Set([DEFAULT_NOTION_VERSION, '2026-03-11']);
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const positiveInteger = /^[1-9][0-9]{0,19}$/;
const statuses = {
  success: 'Success',
  failure: 'Failure',
  cancelled: 'Cancelled',
  skipped: 'Skipped',
  unknown: 'Unknown',
};
const releaseStatuses = { draft: 'Draft', completed: 'Completed' };
const jobs = {
  quality: {
    stage: 'CI',
    title: 'CI Checks',
    name: 'Quality checks',
    failure: 'CI quality checks failed.',
    steps: {
      'Install JavaScript dependencies': 'JavaScript dependency installation failed.',
      'TypeScript check': 'TypeScript check failed.',
      'ESLint check': 'ESLint check failed.',
      'Unit tests': 'Unit tests failed.',
      'Upload coverage': 'Coverage artifact upload failed.',
    },
  },
  build: {
    stage: 'Build',
    title: 'Android Build',
    name: 'Android build',
    failure: 'Android build failed.',
    steps: {
      'Validate production configuration': 'Production release configuration failed validation.',
      'Install missing StoreScan Android SDK packages': 'Android SDK setup failed.',
      'Build the signed release AAB': 'Signed AAB build failed.',
      'Verify signature and bundle metadata': 'AAB verification failed.',
      'Upload verified AAB, checksum and manifest': 'Verified artifact upload failed.',
    },
  },
  deploy: {
    stage: 'Deploy',
    title: 'Internal Deployment',
    name: 'Internal deployment',
    failure: 'Internal deployment failed.',
    steps: {
      'Require a verified artifact ID': 'The verified artifact ID is missing.',
      'Match the downloaded artifact to the build': 'Artifact checksum or manifest verification failed.',
      'Install locked Fastlane dependencies': 'Fastlane dependency installation failed.',
      'Upload the verified bundle to Internal Testing': 'Fastlane Internal Testing upload failed.',
    },
  },
};

export const PROPERTY_TYPES = Object.freeze({
  Name: 'title',
  'Record Key': 'rich_text',
  Repository: 'rich_text',
  Workflow: 'rich_text',
  Stage: 'select',
  Status: 'select',
  'Run ID': 'rich_text',
  Attempt: 'number',
  Job: 'rich_text',
  Branch: 'rich_text',
  'Commit SHA': 'rich_text',
  Actor: 'rich_text',
  Trigger: 'rich_text',
  'Version Name': 'rich_text',
  'Version Code': 'number',
  Mode: 'select',
  Track: 'select',
  'Release Status': 'select',
  'Finished At': 'date',
  'Duration Seconds': 'number',
  'GitHub Logs': 'url',
  'Artifact Link': 'url',
  'Failure Summary': 'rich_text',
});
const requiredOptions = {
  Stage: ['CI', 'Build', 'Deploy'],
  Status: Object.values(statuses),
  Mode: ['CI', 'Build Only', 'Build and Deploy'],
  Track: ['Internal'],
  'Release Status': Object.values(releaseStatuses),
};

class ReportingError extends Error {
  constructor(message, { status, retryAfter, transient = false } = {}) {
    super(message);
    this.status = status;
    this.retryAfter = retryAfter;
    this.transient = transient;
  }
}

function match(value, pattern) {
  return typeof value === 'string' && pattern.exec(value)?.[0] === value;
}

function getContext(env) {
  const repository = env.GITHUB_REPOSITORY;
  const runId = env.GITHUB_RUN_ID;
  const attempt = Number(env.GITHUB_RUN_ATTEMPT);
  const jobKey = env.REPORT_JOB;
  const result = env.REPORT_RESULT;
  const trigger = env.GITHUB_EVENT_NAME;
  const release = trigger === 'workflow_dispatch';
  const workflow = release ? 'Android release' : 'CI';
  const deploySelected = env.REPORT_DEPLOY_SELECTED === 'true';
  if (
    !match(repository, /^[A-Za-z0-9-]{1,100}\/[A-Za-z0-9._-]{1,100}$/) ||
    !match(runId, positiveInteger) ||
    !match(env.GITHUB_RUN_ATTEMPT, positiveInteger) ||
    !Number.isSafeInteger(attempt) ||
    !Object.hasOwn(jobs, jobKey) ||
    !Object.hasOwn(statuses, result) ||
    (!release && (trigger !== 'push' || jobKey !== 'quality')) ||
    (!deploySelected && jobKey === 'deploy' && result !== 'skipped') ||
    env.GITHUB_WORKFLOW !== workflow ||
    env.GITHUB_REF !== 'refs/heads/main' ||
    !match(env.GITHUB_SHA, /^[a-f0-9]{40}$/i) ||
    env.GITHUB_SERVER_URL !== 'https://github.com'
  ) {
    throw new ReportingError('GitHub activity context is invalid or untrusted.');
  }
  return {
    repository,
    runId,
    attempt,
    jobKey,
    result,
    release,
    workflow,
    deploySelected,
    logsUrl: `https://github.com/${repository}/actions/runs/${runId}`,
  };
}

async function fetchFinishedJob(context, token, fetchImpl) {
  if (!token) return undefined;
  const { repository, runId, attempt, jobKey, result, release } = context;
  const name = jobs[jobKey].name;
  const acceptedNames = release && jobKey === 'quality' ? [name, `quality / ${name}`] : [name];
  try {
    const response = await fetchImpl(
      `https://api.github.com/repos/${repository}/actions/runs/${runId}/attempts/${attempt}/jobs?per_page=100`,
      {
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${token}`,
          'X-GitHub-Api-Version': '2026-03-10',
        },
        redirect: 'error',
        signal: AbortSignal.timeout(5_000),
      },
    );
    if (!response.ok) return undefined;
    const data = await response.json();
    if (!Array.isArray(data?.jobs)) return undefined;
    const matching = data.jobs.filter(
      job =>
        acceptedNames.includes(job?.name) &&
        String(job.run_id) === runId &&
        (job.run_attempt === undefined || job.run_attempt === attempt) &&
        job.status === 'completed' &&
        job.conclusion === result,
    );
    return matching.length === 1 ? matching[0] : undefined;
  } catch {
    return undefined;
  }
}

function timestamp(value) {
  if (!match(value, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/)) return undefined;
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : undefined;
}

function artifactLink(value, logsUrl) {
  const prefix = `${logsUrl}/artifacts/`;
  return value?.startsWith(prefix) && match(value.slice(prefix.length), positiveInteger)
    ? value
    : undefined;
}

function recordValues(context, env, finishedJob) {
  const { repository, runId, attempt, jobKey, result, release, workflow, deploySelected, logsUrl } = context;
  const job = jobs[jobKey];
  const code = Number(env.REPORT_VERSION_CODE);
  const hasVersion =
    release &&
    match(env.REPORT_VERSION_NAME, /^[0-9][A-Za-z0-9._-]{0,63}$/) &&
    !env.REPORT_VERSION_NAME.includes('..') &&
    match(env.REPORT_VERSION_CODE, /^[1-9][0-9]{0,9}$/) &&
    code <= 2_100_000_000;
  const versionName = hasVersion ? env.REPORT_VERSION_NAME : undefined;
  const finished = timestamp(finishedJob?.completed_at);
  const started = timestamp(finishedJob?.started_at);
  const failedStep = Array.isArray(finishedJob?.steps)
    ? finishedJob.steps.find(step => step.conclusion === 'failure')?.name
    : undefined;
  const failureSummary =
    result === 'failure'
      ? Object.hasOwn(job.steps, failedStep)
        ? job.steps[failedStep]
        : job.failure
      : undefined;
  return {
    Name: `${job.title} — ${hasVersion && jobKey !== 'quality' ? `v${versionName} (${code})` : 'main'}`,
    'Record Key': `${repository.toLowerCase()}:${runId}:${attempt}:${jobKey}`,
    Repository: repository,
    Workflow: workflow,
    Stage: job.stage,
    Status: statuses[result],
    'Run ID': runId,
    Attempt: attempt,
    Job: jobKey,
    Branch: 'main',
    'Commit SHA': env.GITHUB_SHA,
    Actor: match(env.GITHUB_ACTOR, /^[A-Za-z0-9_-]{1,100}(?:\[bot\])?$/)
      ? env.GITHUB_ACTOR
      : undefined,
    Trigger: env.GITHUB_EVENT_NAME,
    'Version Name': versionName,
    'Version Code': hasVersion ? code : undefined,
    Mode: release ? (deploySelected ? 'Build and Deploy' : 'Build Only') : 'CI',
    Track: jobKey === 'deploy' && deploySelected && result !== 'skipped' ? 'Internal' : undefined,
    'Release Status':
      jobKey === 'deploy' && result === 'success' && Object.hasOwn(releaseStatuses, env.REPORT_RELEASE_STATUS)
        ? releaseStatuses[env.REPORT_RELEASE_STATUS]
        : undefined,
    'Finished At': finished === undefined ? undefined : new Date(finished).toISOString(),
    'Duration Seconds':
      started !== undefined && finished >= started
        ? Math.floor((finished - started) / 1_000)
        : undefined,
    'GitHub Logs': logsUrl,
    'Artifact Link': jobKey === 'quality' ? undefined : artifactLink(env.REPORT_ARTIFACT_URL, logsUrl),
    'Failure Summary': failureSummary,
  };
}

function encodeProperties(values, schema) {
  for (const [name, type] of Object.entries(PROPERTY_TYPES)) {
    if (schema?.[name]?.type !== type) {
      throw new ReportingError(`Notion data source schema mismatch for ${name}.`);
    }
  }
  const selectIds = new Map();
  for (const [name, options] of Object.entries(requiredOptions)) {
    const existing = schema[name].select?.options;
    const ids = new Map();
    for (const option of options) {
      const id = Array.isArray(existing)
        ? existing.find(entry => entry.name === option)?.id
        : undefined;
      if (typeof id !== 'string' || !id) {
        throw new ReportingError(`Notion select option is missing from ${name}.`);
      }
      ids.set(option, id);
    }
    selectIds.set(name, ids);
  }
  return Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== undefined).map(([name, value]) => {
      const type = PROPERTY_TYPES[name];
      if (type === 'title' || type === 'rich_text') {
        return [name, { [type]: [{ type: 'text', text: { content: value } }] }];
      }
      if (type === 'select') {
        return [name, { select: { id: selectIds.get(name).get(value) } }];
      }
      return [name, { [type]: type === 'date' ? { start: value } : value }];
    }),
  );
}

function notionError(response) {
  const { status } = response;
  const messages = {
    400: 'Notion rejected the request. Check the data source schema and API version.',
    401: 'Notion rejected the integration token.',
    403: 'Notion denied the integration permission.',
    404: 'The Notion data source or page is missing or inaccessible.',
    409: 'Notion reported a write conflict.',
    429: 'Notion rate limited the request.',
  };
  const retryAfter = response.headers.get('retry-after');
  return new ReportingError(messages[status] ?? `Notion returned HTTP ${status}.`, {
    status,
    retryAfter: match(retryAfter, /^\d+$/) ? Number(retryAfter) * 1_000 : undefined,
    transient: status === 409 || status === 429 || status >= 500,
  });
}

function notionRequest(config, fetchImpl) {
  return async (method, path, body) => {
    try {
      const response = await fetchImpl(`https://api.notion.com/v1${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${config.token}`,
          'Notion-Version': config.version,
          'Content-Type': 'application/json',
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        redirect: 'error',
        signal: AbortSignal.timeout(5_000),
      });
      if (!response.ok) throw notionError(response);
      return await response.json();
    } catch (error) {
      if (error instanceof ReportingError) throw error;
      throw new ReportingError('Notion request failed or returned an unreadable response.', {
        transient: true,
      });
    }
  };
}

async function waitToRetry(error, attempt, wait) {
  const delay = error.retryAfter ?? 500 * 2 ** attempt;
  if (delay > 15_000) {
    throw new ReportingError('Notion Retry-After exceeds the reporting wait budget.');
  }
  await wait(delay);
}

async function retry(operation, wait) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      if (!error.transient || attempt >= 2) throw error;
      await waitToRetry(error, attempt, wait);
    }
  }
}

function pageId(page) {
  if (page?.object !== 'page' || !match(page.id, uuid)) {
    throw new ReportingError('Notion did not return a valid page.', { transient: true });
  }
  return page.id;
}

async function upsert(config, values, request, wait) {
  const path = `/data_sources/${config.sourceId}`;
  const source = await retry(() => request('GET', path), wait);
  if (source?.object !== 'data_source' || !match(source.id, uuid) ||
      source.id.toLowerCase() !== config.sourceId.toLowerCase()) {
    throw new ReportingError('Notion did not return the configured data source.');
  }
  const properties = encodeProperties(values, source.properties);
  const lookup = async () => {
    const response = await retry(
      () => request('POST', `${path}/query`, {
        page_size: 2,
        filter: { property: 'Record Key', rich_text: { equals: values['Record Key'] } },
      }),
      wait,
    );
    if (!Array.isArray(response?.results) || typeof response.has_more !== 'boolean') {
      throw new ReportingError('Notion did not return a valid record query.');
    }
    if (response.has_more || response.results.length > 1) {
      throw new ReportingError('Multiple Notion rows share the record key.');
    }
    return response.results.length ? pageId(response.results[0]) : null;
  };
  const update = async id => {
    await retry(async () => pageId(await request('PATCH', `/pages/${id}`, { properties })), wait);
    return 'updated';
  };
  const create = async () => {
    const page = await request('POST', '/pages', {
      parent: { type: 'data_source_id', data_source_id: config.sourceId },
      properties,
    });
    pageId(page);
    return 'created';
  };
  for (let attempt = 0; ; attempt += 1) {
    const existing = await lookup();
    if (existing) return update(existing);
    try {
      return await create();
    } catch (error) {
      if (!error.transient) throw error;
      if (error.status === 429) {
        if (attempt >= 2) throw error;
        await waitToRetry(error, attempt, wait);
        continue;
      }
      await waitToRetry(error, 0, wait);
      const reconciled = await lookup();
      if (reconciled) return update(reconciled);
      throw new ReportingError('Notion page creation could not be confirmed after checking the record key.');
    }
  }
}

export async function reportActivity(env, { fetchImpl = fetch, wait = sleep } = {}) {
  if (!env.NOTION_API_TOKEN || !env.NOTION_DATA_SOURCE_ID) return 'skipped';
  const config = {
    token: env.NOTION_API_TOKEN,
    sourceId: env.NOTION_DATA_SOURCE_ID,
    version: env.NOTION_API_VERSION || DEFAULT_NOTION_VERSION,
  };
  if (!match(config.token, /^[A-Za-z0-9_-]{1,512}$/) || !match(config.sourceId, uuid) ||
      !supportedVersions.has(config.version)) {
    throw new ReportingError('Notion token, data source ID or API version configuration is invalid.');
  }
  const context = getContext(env);
  const finishedJob = await fetchFinishedJob(context, env.GH_TOKEN, fetchImpl);
  const values = recordValues(context, env, finishedJob);
  return upsert(config, values, notionRequest(config, fetchImpl), wait);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await reportActivity(process.env);
    console.log(
      result === 'skipped'
        ? 'Notion reporting skipped. Configure NOTION_API_TOKEN and NOTION_DATA_SOURCE_ID to enable it.'
        : `Notion activity ${result}.`,
    );
  } catch (error) {
    const message = error instanceof ReportingError ? error.message : 'Unexpected reporting error.';
    console.warn(`Notion activity unavailable. ${message}`);
  }
}
