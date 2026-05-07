const TIME_PATTERN = '\\d{4}-\\d{2}-\\d{2} \\d{2}:\\d{2}:\\d{2}';
export const DEFAULT_TIME_TEMPLATE = ' <🐥 ${time}>';

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildTemplatePattern(template: string): RegExp {
  const segments = template.split('${time}').map((segment) => escapeRegExp(segment));
  const pattern = segments.join(TIME_PATTERN);
  return new RegExp(`${pattern}$`);
}

function stripKnownSuffixes(line: string, templates: string[]): string {
  let nextLine = line;

  for (const template of templates) {
    nextLine = nextLine.replace(buildTemplatePattern(template), '');
  }

  return nextLine;
}

export function buildCommitTimeSuffix(
  timestamp: string,
  template: string = DEFAULT_TIME_TEMPLATE,
): string {
  return template.split('${time}').join(timestamp);
}

export function transformCommitMessage(
  message: string,
  timestamp: string,
  template: string = DEFAULT_TIME_TEMPLATE,
  removableTemplates: string[] = [template],
): string {
  const eol = message.includes('\r\n') ? '\r\n' : '\n';
  const normalized = message.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  let updated = false;
  const uniqueTemplates = Array.from(
    new Set([DEFAULT_TIME_TEMPLATE, ...removableTemplates, template]),
  );

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];

    if (!line || updated || line.trim() === '' || line.startsWith('#')) {
      continue;
    }

    lines[index] =
      stripKnownSuffixes(line, uniqueTemplates) +
      buildCommitTimeSuffix(timestamp, template);
    updated = true;
  }

  const nextMessage = lines.join('\n');
  return eol === '\n' ? nextMessage : nextMessage.replace(/\n/g, '\r\n');
}
