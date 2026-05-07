import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

function readExecErrorStatus(error: unknown): number | null {
  if (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof error.status === 'number'
  ) {
    return error.status;
  }

  return null;
}

export function execGit(args: string[], cwd: string): string {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
  }).trim();
}

export function resolveRepositoryRoot(cwd: string = process.cwd()): string {
  return execGit(['rev-parse', '--show-toplevel'], cwd);
}

export function resolveHooksDirectory(cwd: string = process.cwd()): string {
  const repositoryRoot = resolveRepositoryRoot(cwd);
  return resolve(repositoryRoot, execGit(['rev-parse', '--git-path', 'hooks'], cwd));
}

export function getCurrentGitUserEmail(cwd: string = process.cwd()): string | null {
  try {
    const email = execGit(['config', '--get', 'user.email'], cwd).trim();
    return email === '' ? null : email;
  } catch (error) {
    if (readExecErrorStatus(error) === 1) {
      return null;
    }

    throw error;
  }
}
