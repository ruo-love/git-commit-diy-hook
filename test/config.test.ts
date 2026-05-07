import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  isEmailAllowed,
  loadGitCommitDiyHookConfig,
  parseGitCommitDiyHookConfig,
  resolveGitCommitDiyHookRuntime,
  resolveKnownTemplates,
  resolveTemplateForEmail,
  shouldRunForCurrentUser,
} from '../src/config.js';

describe('parseGitCommitDiyHookConfig', () => {
  it('returns empty config when not configured', () => {
    expect(parseGitCommitDiyHookConfig({ name: 'demo' })).toEqual({});
  });

  it('normalizes allowed email values', () => {
    expect(
      parseGitCommitDiyHookConfig({
        gitCommitDiyHook: {
          allowedEmails: [' User@Example.com ', 'foo@bar.com'],
          defaultTemplate: ' <🐥 ${time}>',
          formatByEmail: {
            ' Rocket@Example.com ': ' <🚀 ${time}>',
          },
        },
      }),
    ).toEqual({
      allowedEmails: ['user@example.com', 'foo@bar.com'],
      defaultTemplate: ' <🐥 ${time}>',
      formatByEmail: {
        'rocket@example.com': ' <🚀 ${time}>',
      },
    });
  });

  it('rejects invalid config types', () => {
    expect(() =>
      parseGitCommitDiyHookConfig({
        gitCommitDiyHook: {
          allowedEmails: 'user@example.com',
        },
      }),
    ).toThrow(/allowedEmails/);
  });
});

describe('isEmailAllowed', () => {
  it('enables all users when allowedEmails is missing', () => {
    expect(isEmailAllowed({}, 'anyone@example.com')).toBe(true);
  });

  it('only enables whitelisted users when configured', () => {
    const config = { allowedEmails: ['allowed@example.com'] };

    expect(isEmailAllowed(config, 'allowed@example.com')).toBe(true);
    expect(isEmailAllowed(config, 'blocked@example.com')).toBe(false);
    expect(isEmailAllowed(config, null)).toBe(false);
  });
});

describe('resolveTemplateForEmail and resolveKnownTemplates', () => {
  it('uses a user template when configured and falls back to the default template', () => {
    const config = {
      defaultTemplate: ' <🐥 ${time}>',
      formatByEmail: {
        'rocket@example.com': ' <🚀 ${time}>',
      },
    };

    expect(resolveTemplateForEmail(config, 'rocket@example.com')).toBe(
      ' <🚀 ${time}>',
    );
    expect(resolveTemplateForEmail(config, 'other@example.com')).toBe(
      ' <🐥 ${time}>',
    );
    expect(resolveKnownTemplates(config)).toEqual([
      ' <🐥 ${time}>',
      ' <🚀 ${time}>',
    ]);
  });
});

describe('loadGitCommitDiyHookConfig and shouldRunForCurrentUser', () => {
  it('reads the root package.json config and matches the current git email', () => {
    const repoDir = mkdtempSync(join(tmpdir(), 'git-commit-diy-hook-config-'));

    execFileSync('git', ['init', '-q'], { cwd: repoDir });
    execFileSync('git', ['config', 'user.email', 'allowed@example.com'], {
      cwd: repoDir,
    });
    writeFileSync(
      join(repoDir, 'package.json'),
      JSON.stringify(
        {
          name: 'fixture',
          gitCommitDiyHook: {
            allowedEmails: ['allowed@example.com'],
            defaultTemplate: ' <🐥 ${time}>',
            formatByEmail: {
              'allowed@example.com': ' <🚀 ${time}>',
            },
          },
        },
        null,
        2,
      ),
      'utf8',
    );

    expect(loadGitCommitDiyHookConfig(repoDir)).toEqual({
      allowedEmails: ['allowed@example.com'],
      defaultTemplate: ' <🐥 ${time}>',
      formatByEmail: {
        'allowed@example.com': ' <🚀 ${time}>',
      },
    });
    expect(shouldRunForCurrentUser(repoDir)).toBe(true);
    expect(resolveGitCommitDiyHookRuntime(repoDir)).toEqual({
      enabled: true,
      currentEmail: 'allowed@example.com',
      template: ' <🚀 ${time}>',
      knownTemplates: [' <🐥 ${time}>', ' <🚀 ${time}>'],
    });
  });

  it('skips when the current git email is not in the whitelist', () => {
    const repoDir = mkdtempSync(join(tmpdir(), 'git-commit-diy-hook-config-'));

    execFileSync('git', ['init', '-q'], { cwd: repoDir });
    execFileSync('git', ['config', 'user.email', 'blocked@example.com'], {
      cwd: repoDir,
    });
    writeFileSync(
      join(repoDir, 'package.json'),
      JSON.stringify(
        {
          name: 'fixture',
          gitCommitDiyHook: {
            allowedEmails: ['allowed@example.com'],
          },
        },
        null,
        2,
      ),
      'utf8',
    );

    expect(shouldRunForCurrentUser(repoDir)).toBe(false);
  });
});
