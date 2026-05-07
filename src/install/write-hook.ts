import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { resolveHooksDirectory } from '../git.js';

const HOOK_MARKER = '# git-commit-diy-hook managed hook';

export function buildCommitMsgHookScript(): string {
  return `#!/bin/sh
${HOOK_MARKER}
set -eu

ROOT="$(git rev-parse --show-toplevel)"
LOCAL_BIN="$ROOT/node_modules/.bin/git-commit-diy-hook"

if [ -x "$LOCAL_BIN" ]; then
  "$LOCAL_BIN" run "$1"
  exit 0
fi

if command -v git-commit-diy-hook >/dev/null 2>&1; then
  git-commit-diy-hook run "$1"
  exit 0
fi

echo "[git-commit-diy-hook] executable not found. Install dependencies or add the package to PATH." >&2
exit 1
`;
}

export function writeManagedCommitMsgHook(hookPath: string): void {
  const nextScript = buildCommitMsgHookScript();

  if (existsSync(hookPath)) {
    const existingScript = readFileSync(hookPath, 'utf8');

    if (!existingScript.includes(HOOK_MARKER)) {
      throw new Error(
        `Refusing to overwrite unmanaged hook: ${hookPath}. Move it away or merge it manually.`,
      );
    }
  } else {
    mkdirSync(dirname(hookPath), { recursive: true });
  }

  writeFileSync(hookPath, nextScript, 'utf8');
  chmodSync(hookPath, 0o755);
}

export function installCommitMsgHook(cwd: string = process.cwd()): string {
  const hooksDirectory = resolveHooksDirectory(cwd);
  const hookPath = join(hooksDirectory, 'commit-msg');

  writeManagedCommitMsgHook(hookPath);

  return hookPath;
}
