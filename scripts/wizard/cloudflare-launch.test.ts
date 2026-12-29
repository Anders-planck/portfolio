// @vitest-environment node
import { spawnSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { beforeEach, expect, test } from 'vitest'

// The launch wizard against fake git, bun and bunx: nothing reaches a cloud.

const PROD = 'graceful-canary-796'
const PROD_SITE = `https://${PROD}.convex.site`

const FAKES = {
  git: `echo "git $*" >> "$FAKE_LOG"
case "$1" in
  status) [[ " $* " == *" --untracked-files=no "* ]] || echo "?? .codex/" ;;
  rev-parse)
    case "$*" in
      *abbrev-ref*) echo v3/dominio ;;
      *--short*) echo abc1234 ;;
      *@{u}*) echo "\${FAKE_REMOTE:-same}" ;;
      *) echo "\${FAKE_HEAD:-same}" ;;
    esac ;;
esac`,
  bunx: `echo "bunx $*" >> "$FAKE_LOG"
[[ "$1 $2 $3" == "convex env set" ]] && cat > /dev/null
exit 0`,
  bun: 'echo "bun $*" >> "$FAKE_LOG"',
  wslview: 'exit 0',
}

let root: string
let log: string
let done: string

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'launch-wizard-'))
  mkdirSync(join(root, 'scripts/wizard'), { recursive: true })
  copyFileSync(
    'scripts/wizard/cloudflare-launch.sh',
    join(root, 'scripts/wizard/cloudflare-launch.sh'),
  )
  copyFileSync('wrangler.jsonc', join(root, 'wrangler.jsonc'))
  writeFileSync(
    join(root, '.env.local'),
    'CONVEX_DEPLOYMENT=dev:happy-otter-123\nVITE_CONVEX_URL=https://happy-otter-123.convex.cloud\n',
  )
  mkdirSync(join(root, 'bin'))
  for (const [name, body] of Object.entries(FAKES)) {
    writeFileSync(join(root, 'bin', name), `#!/usr/bin/env bash\n${body}\n`, {
      mode: 0o755,
    })
  }
  log = join(root, 'calls.log')
  writeFileSync(log, '')
  done = join(root, 'state/portfolio-launch/done')
})

function runWizard(answers: string[], env: Record<string, string> = {}) {
  return spawnSync(
    'bash',
    [join(root, 'scripts/wizard/cloudflare-launch.sh')],
    {
      input: answers.map((answer) => `${answer}\n`).join(''),
      encoding: 'utf8',
      env: {
        PATH: `${join(root, 'bin')}:${process.env.PATH ?? ''}`,
        HOME: root,
        XDG_STATE_HOME: join(root, 'state'),
        FAKE_LOG: log,
        ...env,
      },
    },
  )
}

function calls(pattern: string) {
  return readFileSync(log, 'utf8')
    .split('\n')
    .filter((line) => line.includes(pattern))
}

function doneSteps() {
  return existsSync(done) ? readFileSync(done, 'utf8').split('\n') : []
}

/** Banner, then the production deployment's name and HTTP Actions URL. */
const PREFLIGHT = ['', PROD, PROD_SITE, '']

test('untracked files alone do not stop the preflight', () => {
  const run = runWizard(PREFLIGHT)

  expect(run.stdout).not.toContain('uncommitted changes')
  expect(run.stdout).toContain(`Production: ${PROD}`)
})

test('an empty value stops the wizard before anything is set', () => {
  const run = runWizard([...PREFLIGHT, '', 'client-secret', '1000001', 'y'])

  expect(run.status).not.toBe(0)
  expect(run.stdout).toContain('AUTH_GITHUB_ID is empty')
  expect(calls('env set')).toEqual([])
  expect(doneSteps()).not.toContain('github')
})

test('a run stopped midway resumes without redoing what it did', () => {
  const first = runWizard([
    ...PREFLIGHT,
    'Iv1.client',
    'client-secret',
    '1000001',
    'y',
    '',
  ])
  expect(first.status).not.toBe(0)
  expect(doneSteps()).toContain('github')

  // Enter keeps the saved deployment; "n" to doing GitHub again.
  const second = runWizard(['', '', '', '', 'n', ''])

  expect(second.stdout).toContain('Done in an earlier run.')
  expect(second.stdout).toContain(`Production: ${PROD}`)
  expect(calls('env set AUTH_GITHUB_ID')).toHaveLength(1)
})

test('a checkout that is not the remote branch deploys nothing', () => {
  mkdirSync(join(root, 'state/portfolio-launch'), { recursive: true })
  writeFileSync(
    join(root, 'state/portfolio-launch/launch.env'),
    `PROD_DEPLOYMENT='${PROD}'\nCONVEX_SITE_URL='${PROD_SITE}'\nCONVEX_CLOUD_URL='https://${PROD}.convex.cloud'\n`,
  )
  const before =
    'github\nr2-dashboard\nr2-token\nanthropic\ngithub-token\ngenerated\n'
  writeFileSync(done, before)

  // Keep the saved values, skip the six steps already done, then "y" to the
  // Convex deploy, should the wizard get that far.
  const run = runWizard(['', '', '', '', ...Array<string>(12).fill('n'), 'y'], {
    FAKE_HEAD: 'local-commit',
    FAKE_REMOTE: 'remote-commit',
  })

  expect(run.status).not.toBe(0)
  expect(run.stdout).toContain('is not the remote branch')
  expect(calls('git fetch')).toHaveLength(1)
  expect(calls('convex deploy')).toEqual([])
  expect(calls('bun ')).toEqual([])
  expect(readFileSync(done, 'utf8')).toBe(before)
})
