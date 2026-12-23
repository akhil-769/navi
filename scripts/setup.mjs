#!/usr/bin/env node
// NaVi one-command setup: `npm run setup`
//
// Sets up everything NaVi needs and builds the Android APK:
//   1. Supabase: sign in, pick or create a project, create the tables, deploy the server functions
//   2. AI chat: your free Groq key, stored only as a Supabase secret (never in the app or on disk)
//   3. Android APK: built for free on Expo's servers
//
// You only sign in (in your browser) and answer a few questions. Every step checks that it
// really worked before moving on, and you can safely run this again if something stops halfway.
//
// Secrets: the AI key and the database password are only kept in memory while this runs. The
// AI key goes to Supabase through a temporary file that is deleted straight away. Only the two
// public values (project URL and publishable key) are written to .env.

import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SUPABASE = 'supabase@3'; // tested with Supabase CLI 3.7
const EAS = 'eas-cli@28'; // tested with EAS CLI 28.5
const GROQ_BASE = process.env.NAVI_SETUP_GROQ_BASE || 'https://api.groq.com/openai/v1';
const MIGRATIONS = [
  '20261217000000_initial_schema.sql',
  '20261217120000_companion_preferences.sql',
  '20261220000000_message_reports.sql',
  '20261221000000_phase7_styles_and_morning.sql',
  '20261222000000_phase8_profile_goals_wellness.sql',
  '20261223000000_phase9_memories.sql',
  '20261224000000_phase12_humour_jokes_reflections.sql',
  '20261225000000_phase13_partner_style.sql',
  '20261226000000_phase14_telugu_voice_checkins.sql',
];
const FUNCTIONS = ['companion-chat', 'delete-account', 'daily-extras'];
const REGIONS = [
  ['ap-south-1', 'Mumbai (best for India)'],
  ['ap-southeast-1', 'Singapore'],
  ['eu-central-1', 'Frankfurt'],
  ['us-east-1', 'North Virginia'],
];

// ---------------------------------------------------------------- output helpers
const tty = process.stdout.isTTY;
const c = (code) => (s) => (tty ? `\x1b[${code}m${s}\x1b[0m` : String(s));
const bold = c('1'), green = c('32'), red = c('31'), yellow = c('33'), dim = c('2'), cyan = c('36');
const say = (s = '') => console.log(s);
const ok = (s) => say(`  ${green('✔')} ${s}`);
const warn = (s) => say(`  ${yellow('!')} ${s}`);
const step = (n, total, title) => say(`\n${bold(cyan(`Step ${n} of ${total}: ${title}`))}`);
class Stop extends Error {}
const stop = (msg) => {
  throw new Stop(msg);
};

// ---------------------------------------------------------------- input helpers
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: tty });
let muted = false;
rl._writeToOutput = (s) => {
  if (!muted) rl.output.write(s);
  else if (s.includes('\n')) rl.output.write('\n');
};
const lines = []; // buffered answers when input is piped (non-interactive use / tests)
let waiting = null;
rl.on('line', (l) => (waiting ? (waiting(l), (waiting = null)) : lines.push(l)));
rl.on('close', () => waiting && waiting(''));
function ask(question, def = '') {
  rl.output.write(`  ${question}${def ? dim(` [${def}]`) : ''}: `);
  return new Promise((resolve) => {
    const done = (l) => resolve(l.trim() || def);
    if (lines.length) {
      const l = lines.shift();
      if (!tty) rl.output.write('\n');
      done(l);
    } else waiting = done;
  });
}
async function askSecret(question) {
  muted = true;
  const v = await ask(`${question} ${dim('(hidden)')}`);
  muted = false;
  if (!tty) rl.output.write('\n');
  return v;
}
async function yes(question, def = true) {
  const a = (await ask(`${question} (${def ? 'Y/n' : 'y/N'})`)).toLowerCase();
  return a ? a.startsWith('y') : def;
}
async function choose(question, options, def = 1) {
  options.forEach((o, i) => say(`    ${i + 1}) ${o}`));
  for (;;) {
    const n = Number(await ask(question, String(def)));
    if (Number.isInteger(n) && n >= 1 && n <= options.length) return n - 1;
    warn(`Please type a number from 1 to ${options.length}.`);
  }
}
const pause = (s) => ask(`${s} ${dim('(press Enter)')}`);

// ---------------------------------------------------------------- running the CLIs
// Runs `npx <args>` without a shell, so values with special characters are passed safely.
const NPX_CLI = [
  path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npx-cli.js'), // Windows
  path.join(path.dirname(process.execPath), '..', 'lib', 'node_modules', 'npm', 'bin', 'npx-cli.js'), // macOS/Linux
].find((p) => fs.existsSync(p));

const FAKE = process.env.NAVI_SETUP_FAKE ? (await import(path.resolve(process.env.NAVI_SETUP_FAKE))).default : null;

/** interactive: the user sees the command and can answer its prompts. Otherwise output is captured. */
function npx(args, { interactive = false } = {}) {
  const full = ['--yes', ...args];
  if (interactive) say(dim(`  $ npx ${args.join(' ')}`));
  if (FAKE) return FAKE(args, { interactive });
  const opts = { cwd: ROOT, encoding: 'utf8', stdio: interactive ? 'inherit' : ['ignore', 'pipe', 'pipe'], env: process.env };
  const r = NPX_CLI
    ? spawnSync(process.execPath, [NPX_CLI, ...full], opts)
    : spawnSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', full, { ...opts, shell: process.platform === 'win32' });
  if (r.error) stop(`Could not run npx: ${r.error.message}`);
  return { status: r.status ?? 1, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}
const supabase = (args, o) => npx([SUPABASE, ...args], o);
const eas = (args, o) => npx([EAS, ...args], o);

/** Parses JSON printed by a CLI, even with log lines around it. */
function parseJson(text) {
  const t = String(text ?? '').trim();
  for (const start of [t.indexOf('['), t.indexOf('{')].filter((i) => i >= 0).sort((a, b) => a - b)) {
    try {
      return JSON.parse(t.slice(start));
    } catch {
      /* try the next candidate */
    }
  }
  return null;
}
const asList = (v) => (Array.isArray(v) ? v : Array.isArray(v?.projects) ? v.projects : Array.isArray(v?.data) ? v.data : []);

function openBrowser(url) {
  if (FAKE || process.env.CI) return;
  const cmd = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  try {
    spawnSync(cmd[0], cmd[1], { stdio: 'ignore' });
  } catch {
    /* the link is printed anyway */
  }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, FAKE ? 0 : ms));

// ---------------------------------------------------------------- checks against the live project
async function http(url, init = {}, timeoutMs = 20000) {
  try {
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
    const text = await res.text();
    let body = null;
    try {
      body = JSON.parse(text);
    } catch {
      /* not JSON */
    }
    return { status: res.status, body, text };
  } catch (e) {
    return { status: 0, body: null, text: String(e?.message ?? e) };
  }
}

/** Which migration files have not been applied yet, judged from what the live API can see. */
async function missingMigrations(url, key) {
  const base = await databaseState(url, key);
  if (base === 'none') return MIGRATIONS;
  if (base === 'unknown') return null;
  const missing = base === 'partial' ? [MIGRATIONS[1]] : [];
  const r = await http(`${url}/rest/v1/message_reports?select=id&limit=1`, { headers: { apikey: key } });
  const exists = r.status === 200 || r.body?.code === '42501' || /permission denied/i.test(r.text);
  if (!exists) missing.push(MIGRATIONS[2]);
  if (!(await columnExists(url, key, 'notification_preferences', 'morning_enabled'))) missing.push(MIGRATIONS[3]);
  if (!(await columnExists(url, key, 'profiles', 'occupation_details'))) missing.push(MIGRATIONS[4]);
  if (!(await columnExists(url, key, 'memories', 'id'))) missing.push(MIGRATIONS[5]);
  if (!(await columnExists(url, key, 'daily_jokes', 'id'))) {
    // Phase 13 only widens a check constraint, which the API cannot see, so it travels with Phase 12.
    missing.push(MIGRATIONS[6], MIGRATIONS[7]);
  } else if (!(await columnExists(url, key, 'voice_checkins', 'id'))) {
    // Phase 13 is safe to repeat, so it is re-sent for anyone who set up at Phase 12.
    missing.push(MIGRATIONS[7]);
  }
  if (!(await columnExists(url, key, 'voice_checkins', 'id'))) missing.push(MIGRATIONS[8]);
  return missing;
}

/** True when the column exists. Signed-out visitors may not read the table, which still proves it. */
async function columnExists(url, key, table, column) {
  const r = await http(`${url}/rest/v1/${table}?select=${column}&limit=1`, { headers: { apikey: key } });
  return r.status === 200 || r.body?.code === '42501' || /permission denied/i.test(r.text);
}

/** 'full' (tables + companion columns), 'partial' (first migration only), 'none', or 'unknown'. */
async function databaseState(url, key) {
  const r = await http(`${url}/rest/v1/profiles?select=companion_name&limit=1`, { headers: { apikey: key } });
  const code = r.body?.code;
  // Signed-out visitors are deliberately not allowed to read profiles, so "permission denied"
  // means the table and column exist.
  if (r.status === 200 || code === '42501' || /permission denied for table profiles/i.test(r.text)) return 'full';
  if (code === '42703' || code === 'PGRST204' || /column .*companion_name/i.test(r.text)) return 'partial';
  if (r.status === 404 || code === 'PGRST205' || code === '42P01') return 'none';
  return 'unknown';
}

async function functionDeployed(url, key, name) {
  const r = await http(`${url}/functions/v1/${name}`, {
    method: 'POST',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    body: '{}',
  });
  // Without a login our functions answer 401 {"error":"unauthorized"}: that proves our code is running.
  return r.status === 401 && r.body?.error === 'unauthorized';
}

// ---------------------------------------------------------------- .env
function writeEnv(url, key) {
  const file = path.join(ROOT, '.env');
  const keep = fs.existsSync(file)
    ? fs
        .readFileSync(file, 'utf8')
        .split(/\r?\n/)
        .filter((l) => l && !/^EXPO_PUBLIC_SUPABASE_(URL|PUBLISHABLE_KEY|ANON_KEY)=/.test(l))
    : ['# Public values only. Never put secret keys here.'];
  fs.writeFileSync(file, [...keep, `EXPO_PUBLIC_SUPABASE_URL=${url}`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${key}`, ''].join('\n'));
}

/** Finds the publishable (public) key in `projects api-keys` output. Never returns a secret key. */
function findPublishableKey(json) {
  const found = [];
  const walk = (v) => {
    if (typeof v === 'string' && v.startsWith('sb_publishable_')) found.push(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(json);
  if (found[0]) return found[0];
  const anon = asList(json).find((k) => k?.name === 'anon' && typeof k.api_key === 'string');
  return anon?.api_key ?? null;
}

// ================================================================ the steps
const TOTAL = 6;
const state = { ref: null, url: null, key: null, dbPassword: null, aiDone: false, apk: false };

async function preflight() {
  say(bold('\nNaVi setup'));
  say('This sets up your free Supabase backend and AI chat, then builds the Android APK.');
  say(`It takes about 15–30 minutes, mostly waiting. You'll sign in to ${bold('Supabase')}, ${bold('Groq')} and ${bold('Expo')} in your browser.`);
  say(dim('You can stop at any time (Ctrl+C) and run `npm run setup` again; finished steps are detected.'));
  const [major] = process.versions.node.split('.').map(Number);
  if (major < 18) stop(`Please install Node.js 18 or newer (you have ${process.versions.node}).`);
  if (!fs.existsSync(path.join(ROOT, 'supabase', 'migrations', MIGRATIONS[0]))) stop('Run this from the NaVi project folder.');
  if (!FAKE && !NPX_CLI) stop('Could not find npm. Please reinstall Node.js from nodejs.org.');
  if (!FAKE && !fs.existsSync(path.join(ROOT, 'node_modules'))) {
    say('\nInstalling the app\'s packages first (one time)…');
    const r = spawnSync(process.execPath, [NPX_CLI.replace('npx-cli.js', 'npm-cli.js'), 'install'], { cwd: ROOT, stdio: 'inherit' });
    if (r.status !== 0) stop('npm install failed. Check your internet connection and try again.');
  }
}

async function supabaseSignIn() {
  step(1, TOTAL, 'Sign in to Supabase');
  let r = supabase(['projects', 'list', '--output-format', 'json']);
  if (r.status !== 0) {
    say('  A browser window will open. Sign in to Supabase (free; "Continue with GitHub" is quickest),');
    say('  then come back here.');
    const login = supabase(['login'], { interactive: true });
    if (login.status !== 0) stop('Supabase sign-in did not finish. Run `npm run setup` to try again.');
    r = supabase(['projects', 'list', '--output-format', 'json']);
    if (r.status !== 0) stop('Signed in, but could not list your Supabase projects. Run `npm run setup` again.');
  }
  ok('Signed in to Supabase');
  return asList(parseJson(r.stdout));
}

async function chooseProject(projects) {
  step(2, TOTAL, 'Your Supabase project');
  const refOf = (p) => p?.ref ?? p?.project_ref ?? p?.id;
  let ref;
  if (projects.length) {
    say('  Your projects:');
    const i = await choose('Use which project?', [...projects.map((p) => `${p.name} ${dim(`(${p.region ?? ''})`)}`), 'Create a new project'], 1);
    if (i < projects.length) ref = refOf(projects[i]);
  }
  if (!ref) ref = await createProject();
  if (!/^[a-z0-9]{20}$/.test(String(ref))) stop(`Unexpected project id "${ref}". Please run setup again.`);
  state.ref = ref;
  state.url = process.env.NAVI_SETUP_URL || `https://${ref}.supabase.co`;

  // Link this folder to the project (needed for the next commands).
  const link = supabase(['link', '--project-ref', ref], { interactive: true });
  if (link.status !== 0) stop('Could not link to the project. Run `npm run setup` again.');

  // The public key is read straight from Supabase: nothing to copy by hand.
  let key = null;
  for (const fmt of [['--output-format', 'json'], ['-o', 'json']]) {
    const k = supabase(['projects', 'api-keys', `--remote=${ref}`, ...fmt]);
    if (k.status === 0) key = findPublishableKey(parseJson(k.stdout));
    if (key) break;
  }
  if (!key) {
    warn('Could not read the publishable key automatically.');
    say(`  Open ${cyan(`https://supabase.com/dashboard/project/${ref}/settings/api-keys`)} and copy the ${bold('publishable')} key.`);
    key = await ask('Paste the publishable key (starts with sb_publishable_)');
  }
  if (!/^(sb_publishable_|eyJ)/.test(key)) stop('That does not look like a publishable key.');
  state.key = key;
  writeEnv(state.url, key);
  ok(`Project ${state.url} connected, and .env written (public values only)`);
}

async function createProject() {
  const orgs = asList(parseJson(supabase(['orgs', 'list', '--output-format', 'json']).stdout));
  if (!orgs.length) stop('No Supabase organization found. Open supabase.com/dashboard once to create one, then run setup again.');
  const org = orgs.length === 1 ? orgs[0] : orgs[await choose('Create it in which organization?', orgs.map((o) => o.name), 1)];
  const name = (await ask('Project name', 'navi')).replace(/[^\w -]/g, '').slice(0, 40) || 'navi';
  say('  Where are most of your users? Pick the closest region:');
  const region = REGIONS[await choose('Region', REGIONS.map(([id, label]) => `${label} ${dim(id)}`), 1)][0];
  // A strong database password, generated here. The app never needs it.
  state.dbPassword = crypto.randomBytes(24).toString('base64').replace(/[^a-zA-Z0-9]/g, '').slice(0, 24);
  say(`\n  Your database password is: ${bold(state.dbPassword)}`);
  say('  Save it in a password manager. The app never uses it, but you need it to manage the database.');
  await pause('Saved it?');
  say('  Creating the project…');
  const r = supabase(['projects', 'create', name, '--org-id', org.id ?? org.slug, '--db-password', state.dbPassword, '--region', region, '--output-format', 'json']);
  const created = parseJson(r.stdout);
  const ref = created?.ref ?? created?.id;
  if (r.status !== 0 || !ref) {
    say(dim(r.stderr.split('\n').slice(-3).join('\n')));
    stop('Supabase could not create the project. The free plan allows 2 active projects; you may need to pause or delete one.');
  }
  say('  Waiting for the project to start (usually 1–3 minutes)…');
  for (let i = 0; i < 60; i++) {
    const p = asList(parseJson(supabase(['projects', 'list', '--output-format', 'json']).stdout)).find((x) => (x.ref ?? x.id) === ref);
    if (p?.status === 'ACTIVE_HEALTHY') break;
    await sleep(10000);
  }
  ok(`Project "${name}" created`);
  return ref;
}

async function setupDatabase() {
  step(3, TOTAL, 'Create the database tables and privacy rules');
  let missing = await missingMigrations(state.url, state.key);
  if (missing === null) {
    await sleep(15000); // a brand-new project can take a moment to answer
    missing = await missingMigrations(state.url, state.key);
  }
  if (missing && missing.length === 0) return ok('Tables already set up and up to date');
  const fresh = !missing || missing.length === MIGRATIONS.length;
  let failed = false;
  if (fresh) {
    if (!state.dbPassword) {
      say("  This needs your project's database password (the one chosen when the project was created).");
      say(dim(`  Forgot it? Reset it at https://supabase.com/dashboard/project/${state.ref}/database/settings`));
      state.dbPassword = await askSecret('Database password');
    }
    failed = supabase(['db', 'push', '--remote', '--yes', '--password', state.dbPassword], { interactive: true }).status !== 0;
  } else {
    // Only newer files are missing: apply just those, in order.
    for (const file of missing) {
      say(`  Adding ${file}…`);
      if (supabase(['db', 'query', '--remote', '--yes', '--file', path.join('supabase', 'migrations', file)], { interactive: true }).status !== 0) {
        failed = true;
        break;
      }
    }
  }
  if (failed) {
    stop(
      'The database setup did not finish. If the password was wrong, run `npm run setup` again.\n' +
        `  Or do it by hand: open https://supabase.com/dashboard/project/${state.ref}/sql/new and run each file\n` +
        `  in supabase/migrations (in date order), then run setup again.`,
    );
  }
  for (let i = 0; i < 6 && (await missingMigrations(state.url, state.key))?.length !== 0; i++) await sleep(5000);
  if ((await missingMigrations(state.url, state.key))?.length !== 0) {
    stop('The tables were created but are not visible yet. Wait a minute and run setup again.');
  }
  ok('Tables, privacy rules (Row Level Security) and checks created');
}

async function deployFunctions() {
  step(4, TOTAL, 'Deploy the secure server functions');
  const r = supabase(['functions', 'deploy', ...FUNCTIONS, '--use-api', '--no-verify-jwt'], { interactive: true });
  if (r.status !== 0) stop('Deploying the server functions failed. Run `npm run setup` again.');
  for (const name of FUNCTIONS) {
    let live = false;
    for (let i = 0; i < 6 && !live; i++) {
      live = await functionDeployed(state.url, state.key, name);
      if (!live) await sleep(5000);
    }
    if (!live) stop(`The "${name}" function was deployed but does not answer yet. Wait a minute and run setup again.`);
    ok(`${name} is live`);
  }
}

async function setupAI() {
  step(5, TOTAL, 'AI chat (free Groq key)');
  say('  Everything except the chat works without this. You can add it now or later (run setup again).');
  if (!(await yes('Set up AI chat now?'))) return warn('Skipped. The chat will say it is not set up yet.');
  say(`  1. Sign in at ${cyan('https://console.groq.com/keys')} (free; Google sign-in works).`);
  say(`  2. Click ${bold('Create API Key')}, give it any name, and copy it.`);
  openBrowser('https://console.groq.com/keys');
  let apiKey, models;
  for (let attempt = 0; attempt < 3; attempt++) {
    apiKey = await askSecret('Paste the key here');
    const r = await http(`${GROQ_BASE}/models`, { headers: { Authorization: `Bearer ${apiKey}` } });
    if (r.status === 200) {
      models = (r.body?.data ?? []).map((m) => m.id).filter((id) => typeof id === 'string');
      break;
    }
    warn(r.status === 401 ? 'Groq did not accept that key. Please copy it again.' : `Could not reach Groq (${r.status || r.text}).`);
  }
  if (!models) stop('No working Groq key. Run `npm run setup` again when you have one.');

  // Chat models only (no speech, safety-filter or tiny models), best first.
  const chat = models.filter((id) => !/whisper|tts|guard|playai|orpheus|distil|embed|compound|-8b|1b|3b/i.test(id));
  const prefer = [/gpt-oss-120b/i, /llama-3\.3-70b/i, /llama-4-maverick/i, /70b|120b/i];
  chat.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  function rank(id) {
    const i = prefer.findIndex((re) => re.test(id));
    return i < 0 ? prefer.length : i;
  }
  if (!chat.length) stop('Your Groq account has no chat models available.');
  const shown = chat.slice(0, 6);
  say('  Which AI model should the companion use? The first one is recommended.');
  const model = shown[await choose('Model', shown, 1)];

  // Prove the key and model work before saving them.
  const test = await http(`${GROQ_BASE}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages: [{ role: 'user', content: 'Reply with just: ready' }], max_tokens: 20 }),
  });
  if (test.status !== 200) stop(`Test message to ${model} failed (${test.status}). Run setup again and choose another model.`);
  ok(`Groq key works with ${model}`);

  // Save as Supabase secrets through a temporary file (deleted right after), so the key never
  // appears in a command line or in your project.
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'navi-')), 'secrets.env');
  try {
    fs.writeFileSync(tmp, `AI_API_KEY=${apiKey}\nAI_BASE_URL=https://api.groq.com/openai/v1\nAI_MODEL=${model}\n`, { mode: 0o600 });
    const r = supabase(['secrets', 'set', '--env-file', tmp]);
    if (r.status !== 0) stop('Could not save the AI key in Supabase. Run `npm run setup` again.');
  } finally {
    fs.rmSync(path.dirname(tmp), { recursive: true, force: true });
  }
  ok('AI key saved as a Supabase secret (not in the app, not on this computer)');
  state.aiDone = true;
}

async function buildApk() {
  step(6, TOTAL, 'Build the Android APK');
  if (!(await yes('Build the APK now? It runs on Expo\'s free servers and takes about 10–30 minutes.'))) {
    return warn('Skipped. Run `npm run setup` again any time to build it.');
  }
  if (eas(['whoami', '--json']).status !== 0) {
    say('  Sign in to your free Expo account (create one at expo.dev/signup if you don\'t have one).');
    if (eas(['login'], { interactive: true }).status !== 0) stop('Expo sign-in did not finish. Run `npm run setup` again.');
  }
  ok('Signed in to Expo');
  if (eas(['init', '--force', '--non-interactive']).status !== 0 && eas(['init'], { interactive: true }).status !== 0) {
    stop('Could not create the Expo project. Run `npm run setup` again.');
  }
  ok('Expo project linked');
  for (const [name, value] of [
    ['EXPO_PUBLIC_SUPABASE_URL', state.url],
    ['EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY', state.key],
  ]) {
    const r = eas(['env:set', '--name', name, '--value', value, '--environment', 'preview', '--visibility', 'plaintext', '--non-interactive']);
    if (r.status !== 0) stop(`Could not save ${name} for the build. Run \`npm run setup\` again.`);
  }
  ok('Build settings saved (public values only)');
  say(`\n  Starting the build. If asked ${bold('"Generate a new Android Keystore?"')}, answer ${bold('Yes')}.`);
  const r = eas(['build', '--platform', 'android', '--profile', 'preview'], { interactive: true });
  if (r.status !== 0) stop('The build did not finish. The message above says why. Run `npm run setup` again to retry.');
  state.apk = true;
  ok('APK built');
}

function finish() {
  say(`\n${bold(green('All done!'))}`);
  say(`  • Backend: ${state.url}`);
  say(`  • AI chat: ${state.aiDone ? 'ready' : 'not set up yet (run setup again to add it)'}`);
  if (state.apk) say('  • APK: open the link above on your phone, download it and install it.');
  say('  • To try it without installing: `npx expo start` and scan the QR code with Expo Go.');
  say('  • Then work through TESTING.md on your phone.');
  say(dim('\n  New Supabase projects ask new users to confirm their email. The confirmation link may open a'));
  say(dim('  page that does not load; that is fine, the email is confirmed. Then log in in the app.'));
}

try {
  await preflight();
  const projects = await supabaseSignIn();
  await chooseProject(projects);
  await setupDatabase();
  await deployFunctions();
  await setupAI();
  await buildApk();
  finish();
  rl.close();
} catch (e) {
  rl.close();
  if (e instanceof Stop) {
    say(`\n  ${red('✖')} ${e.message}`);
    process.exitCode = 1;
  } else throw e;
}
