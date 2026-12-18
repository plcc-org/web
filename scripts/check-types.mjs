// Type-checks the project, `.astro` files included: `tsc`, reading Astro components
// through the content mapper registered in tsconfig.json.
//
// A script rather than a bare `tsc` because tsc reports on every source file it
// reaches, and @tinacms/astro ships raw `.astro` and `.ts` that doesn't pass our
// strict settings. `skipLibCheck` covers only `.d.ts`, and `exclude` doesn't apply to
// imported files, so there is no tsconfig setting for this. Errors under node_modules
// are counted but don't fail the check; everything else does, including errors that
// name no file, such as a bad tsconfig.
//
// --runExternalCode is TypeScript's opt-in for mappers, which run code from
// node_modules.

import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const tsc = fileURLToPath(new URL('../node_modules/typescript/bin/tsc', import.meta.url))
const result = spawnSync(process.execPath, [tsc, '--noEmit', '--runExternalCode', '--pretty', 'false'], {
  cwd: fileURLToPath(new URL('..', import.meta.url)),
  encoding: 'utf8',
  maxBuffer: 64 * 1024 * 1024,
})

if (result.error) {
  console.error(`✗ check: could not run tsc — ${result.error.message}`)
  process.exit(1)
}

// A diagnostic starts at column 0; its elaboration lines are indented beneath it.
const diagnostics = result.stdout.split(/\r?\n(?=\S)/).filter((text) => text.trim())
const ours = diagnostics.filter((text) => !text.startsWith('node_modules/'))
const ignored = diagnostics.length - ours.length

if (result.stderr.trim()) console.error(result.stderr.trim())
if (ours.length) console.error(ours.join('\n').trimEnd())

// tsc failing without saying why (a crash, a signal) must not read as a pass.
const unexplained = result.status !== 0 && diagnostics.length === 0
if (ours.length || unexplained) {
  console.error(
    `✗ check: ${ours.length ? `${ours.length} type error(s)` : `tsc exited with ${result.status ?? result.signal}`}`
  )
  process.exit(1)
}

console.log(`✓ check: no type errors${ignored ? ` (${ignored} in node_modules ignored)` : ''}`)
