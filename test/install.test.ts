import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { buildCommitMsgHookScript, writeManagedCommitMsgHook } from '../src/install/write-hook.js';

describe('writeManagedCommitMsgHook', () => {
  it('writes the managed hook script', () => {
    const tempDirectory = mkdtempSync(join(tmpdir(), 'git-commit-diy-hook-'));
    const hookPath = join(tempDirectory, 'commit-msg');

    writeManagedCommitMsgHook(hookPath);

    expect(readFileSync(hookPath, 'utf8')).toBe(buildCommitMsgHookScript());
  });

  it('updates a managed hook in place', () => {
    const tempDirectory = mkdtempSync(join(tmpdir(), 'git-commit-diy-hook-'));
    const hookPath = join(tempDirectory, 'commit-msg');

    writeManagedCommitMsgHook(hookPath);
    chmodSync(hookPath, 0o644);

    writeManagedCommitMsgHook(hookPath);

    expect(readFileSync(hookPath, 'utf8')).toBe(buildCommitMsgHookScript());
  });

  it('refuses to overwrite an unmanaged hook', () => {
    const tempDirectory = mkdtempSync(join(tmpdir(), 'git-commit-diy-hook-'));
    const hookPath = join(tempDirectory, 'commit-msg');

    writeFileSync(hookPath, '#!/bin/sh\necho custom\n', 'utf8');

    expect(() => writeManagedCommitMsgHook(hookPath)).toThrow(
      /Refusing to overwrite unmanaged hook/,
    );
  });
});
