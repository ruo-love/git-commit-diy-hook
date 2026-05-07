import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { getCurrentGitUserEmail, resolveRepositoryRoot } from './git.js';

export interface GitCommitDiyHookConfig {
  allowedEmails?: string[];
  defaultTemplate?: string;
  formatByEmail?: Record<string, string>;
}

export interface GitCommitDiyHookRuntime {
  enabled: boolean;
  currentEmail: string | null;
  template: string;
  knownTemplates: string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function parseGitCommitDiyHookConfig(
  packageJson: unknown,
): GitCommitDiyHookConfig {
  if (!isRecord(packageJson)) {
    throw new Error('package.json content must be an object.');
  }

  const rawConfig = packageJson.gitCommitDiyHook;

  if (rawConfig === undefined) {
    return {};
  }

  if (!isRecord(rawConfig)) {
    throw new Error('package.json "gitCommitDiyHook" must be an object.');
  }

  const rawAllowedEmails = rawConfig.allowedEmails;
  const rawDefaultTemplate = rawConfig.defaultTemplate;
  const rawFormatByEmail = rawConfig.formatByEmail;

  if (
    rawAllowedEmails !== undefined &&
    (!Array.isArray(rawAllowedEmails) ||
      rawAllowedEmails.some((item) => typeof item !== 'string'))
  ) {
    throw new Error(
      'package.json "gitCommitDiyHook.allowedEmails" must be an array of strings.',
    );
  }

  if (rawDefaultTemplate !== undefined && typeof rawDefaultTemplate !== 'string') {
    throw new Error(
      'package.json "gitCommitDiyHook.defaultTemplate" must be a string.',
    );
  }

  if (rawFormatByEmail !== undefined) {
    if (!isRecord(rawFormatByEmail)) {
      throw new Error(
        'package.json "gitCommitDiyHook.formatByEmail" must be an object.',
      );
    }

    for (const value of Object.values(rawFormatByEmail)) {
      if (typeof value !== 'string') {
        throw new Error(
          'package.json "gitCommitDiyHook.formatByEmail" values must be strings.',
        );
      }
    }
  }

  const config: GitCommitDiyHookConfig = {};

  if (rawAllowedEmails !== undefined) {
    config.allowedEmails = rawAllowedEmails.map((item) => normalizeEmail(item));
  }

  if (rawDefaultTemplate !== undefined) {
    config.defaultTemplate = rawDefaultTemplate;
  }

  if (rawFormatByEmail !== undefined) {
    config.formatByEmail = Object.fromEntries(
      Object.entries(rawFormatByEmail as Record<string, string>).map(
        ([email, template]) => [normalizeEmail(email), template],
      ),
    );
  }

  return config;
}

export function loadGitCommitDiyHookConfig(
  cwd: string = process.cwd(),
): GitCommitDiyHookConfig {
  const repositoryRoot = resolveRepositoryRoot(cwd);
  const packageJsonPath = join(repositoryRoot, 'package.json');

  if (!existsSync(packageJsonPath)) {
    return {};
  }

  const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8')) as unknown;
  return parseGitCommitDiyHookConfig(packageJson);
}

export function isEmailAllowed(
  config: GitCommitDiyHookConfig,
  email: string | null,
): boolean {
  if (config.allowedEmails === undefined) {
    return true;
  }

  if (email === null) {
    return false;
  }

  return config.allowedEmails.includes(normalizeEmail(email));
}

export function shouldRunForCurrentUser(cwd: string = process.cwd()): boolean {
  return resolveGitCommitDiyHookRuntime(cwd).enabled;
}

export function resolveTemplateForEmail(
  config: GitCommitDiyHookConfig,
  email: string | null,
): string {
  if (email !== null && config.formatByEmail?.[normalizeEmail(email)] !== undefined) {
    return config.formatByEmail[normalizeEmail(email)] as string;
  }

  return config.defaultTemplate ?? ' <🐥 ${time}>';
}

export function resolveKnownTemplates(config: GitCommitDiyHookConfig): string[] {
  return Array.from(
    new Set([
      config.defaultTemplate ?? ' <🐥 ${time}>',
      ...Object.values(config.formatByEmail ?? {}),
    ]),
  );
}

export function resolveGitCommitDiyHookRuntime(
  cwd: string = process.cwd(),
): GitCommitDiyHookRuntime {
  const config = loadGitCommitDiyHookConfig(cwd);
  const email = getCurrentGitUserEmail(cwd);

  return {
    enabled: isEmailAllowed(config, email),
    currentEmail: email,
    template: resolveTemplateForEmail(config, email),
    knownTemplates: resolveKnownTemplates(config),
  };
}
