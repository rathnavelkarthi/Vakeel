import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const REPO_ROOT = path.resolve(__dirname, '..', '..')

const require = createRequire(path.join(REPO_ROOT, 'package.json'))
const ts = require('typescript')

const moduleCache = new Map()

function resolveTsFile(baseDir, specifier) {
  const candidates = [
    path.resolve(baseDir, specifier),
    path.resolve(baseDir, `${specifier}.ts`),
    path.resolve(baseDir, `${specifier}.tsx`),
    path.resolve(baseDir, specifier, 'index.ts'),
    path.resolve(baseDir, specifier, 'index.tsx'),
  ]
  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate
    }
  }
  throw new Error(`Cannot resolve TypeScript module "${specifier}" from "${baseDir}"`)
}

/**
 * Transpiles and evaluates a local TypeScript module under `src/` in-memory
 * using the repo's installed TypeScript compiler (CommonJS emit in a VM sandbox).
 */
export function loadTsModule(relPathFromRepo) {
  const absPath = path.isAbsolute(relPathFromRepo)
    ? relPathFromRepo
    : path.resolve(REPO_ROOT, relPathFromRepo)

  if (moduleCache.has(absPath)) {
    return moduleCache.get(absPath).exports
  }

  let source = fs.readFileSync(absPath, 'utf8')
  // Strip `import.meta` access so Node CJS VM evaluation succeeds for browser modules like chatApi.ts
  source = source.replace(/import\.meta\b/g, '({ env: {} })')

  const result = ts.transpileModule(source, {
    fileName: absPath,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
      jsx: ts.JsxEmit.ReactJSX,
    },
  })

  const mod = { exports: {} }
  moduleCache.set(absPath, mod)

  const dir = path.dirname(absPath)
  const localRequire = (specifier) => {
    if (specifier.startsWith('.')) {
      const resolved = resolveTsFile(dir, specifier)
      return loadTsModule(resolved)
    }
    return require(specifier)
  }

  const wrapper = new vm.Script(
    `(function(exports, require, module, __filename, __dirname) {\n${result.outputText}\n})`,
    { filename: absPath }
  )
  const fn = wrapper.runInThisContext()
  fn(mod.exports, localRequire, mod, absPath, dir)
  return mod.exports
}
