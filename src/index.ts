export { formatTimestamp } from './core/time.js';
export {
  buildCommitTimeSuffix,
  DEFAULT_TIME_TEMPLATE,
  transformCommitMessage,
} from './core/transform.js';
export {
  isEmailAllowed,
  loadGitCommitDiyHookConfig,
  parseGitCommitDiyHookConfig,
  resolveGitCommitDiyHookRuntime,
  resolveKnownTemplates,
  resolveTemplateForEmail,
  shouldRunForCurrentUser,
} from './config.js';
export { buildCommitMsgHookScript, installCommitMsgHook, writeManagedCommitMsgHook } from './install/write-hook.js';
