const ROLE_STORAGE_KEY = 'mrk_roles_v1';
const ROLES_VERSION_KEY = 'mrk_roles_version_v1';
const CURRENT_ROLES_VERSION = '5';
const MESSAGES_STORAGE_KEY = 'mrk_messages_v1';
const GROUP_MESSAGES_STORAGE_KEY = 'mrk_group_messages_v1';
const SESSIONS_STORAGE_KEY = 'mrk_sessions_v1';
const SUMMARIES_STORAGE_KEY = 'mrk_summaries_v1';
const SESSION_ID_KEY = 'mrk_session_v1';
const LAYOUT_MODE_KEY = 'mrk_layout_mode_v1';
const DEFAULT_SESSION_MODE_KEY = 'mrk_default_mode_v1';
const MODEL_SELECTION_KEY = 'mrk_model_selection_v1';
const SUMMARY_MODEL_KEY = 'mrk_summary_model_v1';
const LOCALE_KEY = 'mrk_locale_v1';
const PANEL_ID = 'multirole-kanban';
const STYLE_VERSION = '10';
const SUMMARY_LOAD_KEY_SUFFIX = '__summary__';
const GROUP_LOAD_KEY_SUFFIX = '__group__';
const ANTIGRAVITY_PROVIDER = 'antigravity';

const STATE_ENDPOINT = '/api/multirole-kanban/state';
const ASK_ENDPOINT = '/api/multirole-kanban/ask';
const MODEL_ENDPOINT = '/api/multirole-kanban/model';

const ROLE_ACCENTS = [
  '#3964FE', // Cobalt
  '#0D9488', // Teal
  '#D97706', // Amber
  '#7C3AED', // Violet
  '#E11D48', // Rose
  '#0284C7', // Cerulean
];

module.exports = {
  ROLE_STORAGE_KEY,
  ROLES_VERSION_KEY,
  CURRENT_ROLES_VERSION,
  MESSAGES_STORAGE_KEY,
  GROUP_MESSAGES_STORAGE_KEY,
  SESSIONS_STORAGE_KEY,
  SUMMARIES_STORAGE_KEY,
  SESSION_ID_KEY,
  LAYOUT_MODE_KEY,
  DEFAULT_SESSION_MODE_KEY,
  MODEL_SELECTION_KEY,
  SUMMARY_MODEL_KEY,
  LOCALE_KEY,
  PANEL_ID,
  STYLE_VERSION,
  SUMMARY_LOAD_KEY_SUFFIX,
  GROUP_LOAD_KEY_SUFFIX,
  ANTIGRAVITY_PROVIDER,
  STATE_ENDPOINT,
  ASK_ENDPOINT,
  MODEL_ENDPOINT,
  ROLE_ACCENTS,
};
