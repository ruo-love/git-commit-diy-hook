#!/usr/bin/env node

import { readFileSync, writeFileSync } from 'node:fs';

import { resolveGitCommitDiyHookRuntime } from './config.js';
import { formatTimestamp } from './core/time.js';
import { transformCommitMessage } from './core/transform.js';
import { installCommitMsgHook } from './install/write-hook.js';

function printHelp(): void {
  console.log(`git-commit-diy-hook

Usage:
  git-commit-diy-hook run <message-file>
  git-commit-diy-hook install

Commands:
  run      Add or replace the fixed <🐥 YYYY-MM-DD HH:MM:SS> suffix in the commit title.
  install  Install a managed commit-msg hook into the current Git repository.
`);
}

function runCommand(args: string[]): void {
  const messageFile = args[0];

  if (!messageFile) {
    throw new Error('Missing commit message file path.');
  }

  const runtime = resolveGitCommitDiyHookRuntime();

  if (!runtime.enabled) {
    return;
  }

  const currentMessage = readFileSync(messageFile, 'utf8');
  const nextMessage = transformCommitMessage(
    currentMessage,
    formatTimestamp(),
    runtime.template,
    runtime.knownTemplates,
  );

  writeFileSync(messageFile, nextMessage, 'utf8');
}

function installCommand(): void {
  const hookPath = installCommitMsgHook();
  console.log(`Installed commit-msg hook: ${hookPath}`);
}

function main(): void {
  const [command, ...args] = process.argv.slice(2);

  switch (command) {
    case undefined:
    case '-h':
    case '--help':
      printHelp();
      return;
    case 'run':
      runCommand(args);
      return;
    case 'install':
      installCommand();
      return;
    default:
      throw new Error(`Unknown command: ${command}`);
  }
}

try {
  main();
} catch (error) {
  const message =
    error instanceof Error ? error.message : 'Unknown CLI failure.';
  console.error(`[git-commit-diy-hook] ${message}`);
  process.exit(1);
}
