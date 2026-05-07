import { describe, expect, it } from 'vitest';

import {
  buildCommitTimeSuffix,
  transformCommitMessage,
} from '../src/core/transform.js';

describe('transformCommitMessage', () => {
  it('adds the suffix to the first non-empty non-comment line', () => {
    const result = transformCommitMessage('feat: init\n\nbody\n', '2026-05-07 10:20:30');

    expect(result).toBe(`feat: init${buildCommitTimeSuffix('2026-05-07 10:20:30')}\n\nbody\n`);
  });

  it('replaces an existing suffix in the same format', () => {
    const result = transformCommitMessage(
      'feat: init <🐥 2026-05-07 10:00:00>\n',
      '2026-05-07 10:20:30',
    );

    expect(result).toBe(`feat: init${buildCommitTimeSuffix('2026-05-07 10:20:30')}\n`);
  });

  it('preserves comments and body content', () => {
    const result = transformCommitMessage(
      '\n# comment\nfix: bug\n\nbody line\n# trailing comment\n',
      '2026-05-07 10:20:30',
    );

    expect(result).toBe(
      `\n# comment\nfix: bug${buildCommitTimeSuffix('2026-05-07 10:20:30')}\n\nbody line\n# trailing comment\n`,
    );
  });

  it('preserves CRLF endings', () => {
    const result = transformCommitMessage(
      'chore: sync\r\n\r\nbody\r\n',
      '2026-05-07 10:20:30',
    );

    expect(result).toBe(
      `chore: sync${buildCommitTimeSuffix('2026-05-07 10:20:30')}\r\n\r\nbody\r\n`,
    );
  });

  it('supports a custom template', () => {
    const result = transformCommitMessage(
      'feat: init\n',
      '2026-05-07 10:20:30',
      ' <🚀 ${time}>',
    );

    expect(result).toBe('feat: init <🚀 2026-05-07 10:20:30>\n');
  });

  it('replaces a previous suffix when switching templates', () => {
    const result = transformCommitMessage(
      'feat: init <🐥 2026-05-07 10:00:00>\n',
      '2026-05-07 10:20:30',
      ' 【🚀 ${time}】',
      [' <🐥 ${time}>', ' 【🚀 ${time}】'],
    );

    expect(result).toBe('feat: init 【🚀 2026-05-07 10:20:30】\n');
  });
});
