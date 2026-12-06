#!/usr/bin/env node
/**
 * Command-line entry for dsh.
 * @module @deepseek-ai/dsh/bin
 */

/* v8 ignore file -- built-bin acceptance exercises this self-executing dispatch. */

import { readFileSync } from 'node:fs'
import { enableCompileCache } from 'node:module'
import { fileURLToPath } from 'node:url'
import { parseDshArgs } from './args.ts'
import type { RunProfileOptions } from './profile-boot.ts'

if (process.env.NODE_DISABLE_COMPILE_CACHE === undefined) {
  try {
    enableCompileCache()
  } catch {
    // Compile cache is best-effort on read-only or restricted filesystems.
  }
}

let cachedCliVersion: string | undefined

function readCliVersion(): string {
  if (cachedCliVersion !== undefined) return cachedCliVersion
  const raw = readFileSync(fileURLToPath(new URL('../package.json', import.meta.url)), 'utf8')
  const version = (JSON.parse(raw) as { version?: unknown }).version
  if (typeof version !== 'string' || version.trim() === '') {
    throw new Error('dsh: missing version in package.json')
  }
  cachedCliVersion = version
  return version
}

/** Installation-owned dependencies supplied by a packaged CLI launcher. */
export type RunCliOptions = Pick<RunProfileOptions, 'packageManager'> & {
  /** Permit plugin commands for Desktop's existing profile; reserved for its installed carrier. */
  manageDesktopProfile?: boolean
}

/**
 * Run the public dsh command-line interface.
 * @param options - Package runtime and Desktop profile access supplied by the installation.
 * @returns a promise that settles when the selected command mode finishes.
 */
export async function runCli(options: RunCliOptions = {}): Promise<void> {
  const version = readCliVersion()
  const { manageDesktopProfile, ...profileOptions } = options
  const invocation = parseDshArgs(process.argv.slice(2), version, manageDesktopProfile)

  switch (invocation.mode) {
    case 'exit':
      process.exitCode = invocation.exitCode
      return
    case 'profile': {
      const [{ loadLayeredEnv, StartupError }, { resolveDshHome }, { runProfile }, { reportStartupFailure }] = await Promise.all([
        import('@deepseek-ai/dsh-app-boot'),
        import('@deepseek-ai/dsh-home-paths'),
        import('./profile-boot.ts'),
        import('./startup-diagnostics.ts'),
      ])
      try {
        await runProfile({
          environment: loadLayeredEnv('dsh'),
          profile: invocation.profile,
          fromDefaultProfile: invocation.fromDefaultProfile,
          patchFiles: invocation.patches,
          args: invocation.args,
          ...profileOptions,
        })
      } catch (error) {
        if (!(error instanceof StartupError)) throw error
        await reportStartupFailure(error, { home: resolveDshHome(), version, profile: invocation.profile })
        process.exit(1)
      }
      break
    }
    case 'plugin': {
      const { runPlugin } = await import('./plugin.ts')
      process.exitCode = await runPlugin(invocation.profile, invocation.args, options.packageManager)
      break
    }
    case 'dump-config': {
      const { runDumpConfig } = await import('./dump-config.ts')
      runDumpConfig(
        invocation.profile,
        invocation.defaultOnly,
        invocation.patches,
        invocation.fromDefaultProfile,
      )
      break
    }
    case 'dump-config-schema': {
      const { runDumpConfigSchema } = await import('./dump-config-schema.ts')
      await runDumpConfigSchema(invocation.profile, invocation.patches, invocation.fromDefaultProfile)
      break
    }
    default:
      invocation satisfies never
      throw new Error(`dsh: unhandled invocation mode ${JSON.stringify(invocation)}`)
  }
}

if (import.meta.main) {
  await runCli()
}
