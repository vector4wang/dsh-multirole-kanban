const { LOCALE_KEY } = require('./constants.cjs');

const MESSAGES = {
  zh: {
    pluginTitle: '多角色看板',
    newChat: '新对话',
    unnamedRole: '未命名角色',
    emptyReply: '（无回复）',
    roleInitialFallback: '角',
    historyChats: '历史对话',
    rolesCount: '{active}/{total} 角色',
    rolesCountSimple: '{count} 个角色',
    layoutBoard: '看板布局',
    layoutGrid: '网格',
    layoutGridTitle: '自适应均衡网格布局',
    layoutColumns: '泳道',
    layoutColumnsTitle: '全高横向泳道布局',
    manageRolesHint: '设置中管理角色',
    collapseSidebar: '收起历史对话栏',
    expandSidebar: '展开历史对话栏',
    replying: '回复中…',
    generating: '生成中',
    thinking: '思考中…',
    reasoningTitle: '思考过程',
    reasoningStreaming: '思考中…',
    turnsCount: '{count} 轮对话',
    stoppedByUser: '已停止生成',
    stop: '停止',
    stopAll: '停止全部',
    stopRoleTitle: '停止该角色生成',
    stopAllTitle: '停止当前会话所有生成任务',
    retryLast: '重试上一轮回复',
    zoomView: '放大查看',
    close: '关闭',
    closeEsc: '关闭 (Esc)',
    copyReply: '复制回复',
    copied: '已复制',
    copyLabel: '复制',
    codeLabel: '代码',
    wrapLabel: '换行',
    unwrapLabel: '不换行',
    footnotesLabel: '脚注',
    pin: '置顶',
    unpin: '取消置顶',
    rename: '重命名',
    deleteChat: '删除此对话',
    deleteRole: '删除角色',
    editRole: '编辑角色',
    addRole: '添加角色',
    enableRoleTitle: '点击启用此角色',
    disableRoleTitle: '点击禁用此角色',
    dragOrderTitle: '拖拽调整角色顺序',
    dragOrderShort: '拖拽排序',
    disabledRoles: '已关闭 ({count})',
    enableAll: '全部开启',
    enableAllCount: '全部开启 ({count})',
    reopenRoleTitle: '点击重新开启「{name}」',
    viewRoleHistory: '查看该角色历史回复',
    viewRoleHistoryAria: '查看{name}历史回复',
    noRolesConfigured: '还没有配置角色',
    allRolesDisabled: '当前所有角色均已关闭',
    noRolesGuide: '请前往左侧「设置 → 多角色看板」添加角色后开始提问',
    allRolesDisabledGuide: '点击上方任意已关闭角色标签可单独恢复，或一键开启全部角色',
    noMessagesYet: '暂无对话内容',
    noPromptYet: '暂无引导词',
    scrollToBottom: '回到底部',
    followDefaultModel: '跟随默认 ({label})',
    followDshDefaultModel: '跟随 DSH 默认模型',
    followBoardModel: '跟随看板默认模型',
    selectBoardModelTitle: '选择多角色看板专用模型（不影响 DSH 主对话模型）',
    agentChannelSuffix: '（Agent 通道，不推荐）',
    agentChannelPill: 'Agent 通道易拦截，建议选纯对话模型',
    antigravityEmptyError:
      '当前使用的是 antigravity（Agent 通道），触发工具调用时会被拦截导致无正文输出；请在输入框上方或角色设置中切换为纯对话模型（如 deepseek / openai 等）后重试',
    emptyResponseError: '模型未返回正文内容（仅返回思考过程或空响应），请点击重试',
    composerHint: 'Enter 发送 · Shift+Enter 换行',
    composerPlaceholderEmpty: '请先启用至少一个角色',
    composerPlaceholder: '向已启用的 {count} 个角色同时提问…',
    send: '发送',
    errorPrefix: '错误：{message}',
    requestFailed: '请求失败 ({status}): {text}',
    streamReadFailed: '无法读取流',
    streamFailed: '流式请求失败',
    summarize: '综合总结',
    summarizeTitle: '基于当前各角色最新观点生成主持人综合总结',
    summarizing: '总结中…',
    summaryTitle: '主持人综合总结',
    summaryRefresh: '重新总结',
    summaryDismiss: '隐藏',
    summaryDelete: '清除总结',
    summaryNeedReplies: '至少需要 1 个角色有回复内容才能生成总结',
    summaryModeratorName: '主持人',
    exportMd: '导出 MD',
    exportMdTitle: '导出当前会话为 Markdown 文件',
    exportedOk: '已导出 Markdown',
    copiedMdOk: '已复制 Markdown 到剪贴板',
    roleDeletedUndo: '已删除角色「{name}」',
    undo: '撤销',
    sessionDeletedUndo: '已删除对话「{title}」',
    settingsTitle: '角色管理',
    settingsSubtitle: '拖拽卡片调整看板顺序，点击编辑按钮自定义引导词与专属模型',
    roleNameLabel: '角色名称',
    roleNamePlaceholder: '例如：资深架构师、安全专家…',
    roleModelLabel: '专属模型（可选）',
    roleModelHint: '留空则跟随看板顶部选择的默认模型（仅列出当前 DSH 可用模型）',
    roleModelUnavailable: '当前 DSH 不可用',
    roleModelInheritShort: '默认模型',
    roleModelPickerTitle: '为「{name}」选择专属模型（仅限 DSH 可用模型，留空跟随默认）',
    roleModelCatalogEmpty: '未获取到 DSH 模型列表，请重启 DSH 后重试',
    rolePromptChars: '{n} 字',
    roleEditPromptHint: '点击编辑',
    settingsFilterPlaceholder: '搜索角色名或模型…',
    settingsStatActive: '启用中',
    settingsStatCustomModel: '专属模型',
    settingsStatStorage: '数据存储',
    settingsModelRowLabel: '模型',
    settingsNoMatch: '没有匹配筛选条件的角色',
    rolePromptLabel: '角色引导词（System Prompt）',
    rolePromptPlaceholder: '描述该角色的视角、分析框架与输出要求…',
    roleResetPrompt: '恢复默认引导词',
    roleCustomPromptBadge: '已自定义',
    rolePresetPromptBadge: '默认模板',
    roleModelOverrideBadge: '专属模型',
    cancel: '取消',
    save: '保存',
    noRolesSettingsEmpty: '暂无角色，点击右上角「添加角色」或加载预设角色包开始配置。',
    presetsBtn: '预设角色包',
    presetsTitle: '选择预设角色包',
    presetsSubtitle: '快速切换到不同场景的角色组合，可选择追加或替换现有角色',
    presetAppend: '追加',
    presetReplace: '替换现有',
    presetLoaded: '已加载预设「{name}」',
    importJson: '导入',
    exportJson: '导出',
    importJsonTitle: '从 JSON 文件导入角色配置',
    exportJsonTitle: '导出角色配置为 JSON 文件',
    importOk: '已导入 {count} 个角色',
    importInvalid: 'JSON 格式无效，未找到有效角色数组',
    resetDefaults: '恢复默认',
    resetDefaultsConfirm: '确定用默认 5 个角色替换当前配置？历史消息会保留但角色 ID 将重置。',
    confirmAction: '确认替换',
    storageHost: 'Host 持久化',
    storageLocal: '本地存储',
    storageSyncing: '同步中',
    storageHostTitle: '数据保存在 DSH Host 端 JSON 文件中，不受浏览器 5MB 限制',
    storageLocalTitle: '当前使用浏览器本地存储（Host 接口不可用时自动降级）',
    storageQuotaWarning: '浏览器本地存储空间不足，部分缓存未写入（建议启用 Host 持久化）',
    languageLabel: '界面语言',
    langAuto: '自动',
    langZh: '中文',
    langEn: 'English',
    deleteConfirmBtn: '确认删除',
    cleanOrphansTip: '当前有 {count} 条已删除角色的孤儿历史记录',
    cleanOrphansBtn: '清理',
    cleanOrphansDone: '已清理孤儿历史记录',
    modeRoundRobin: '轮流回答',
    modeGroupChat: '群聊',
    modeRoundRobinTitle: '轮流回答模式：多列卡片并行作答，各角色独立上下文',
    modeGroupChatTitle: '群聊模式：共享聊天时间线，@ 点名成员依次接话讨论',
    newRoundRobinChat: '新建轮流回答',
    newGroupChat: '新建群聊',
    groupMembers: '群成员',
    groupMembersCount: '{active}/{total} 在线',
    groupOfflineMembers: '已停用 ({count})',
    groupDiscussAll: '全员接话',
    groupDiscussAllTitle: '让所有在线成员按顺序依次基于群聊上下文发言',
    groupSpeakNow: '接话',
    groupSpeakNowTitle: '让「{name}」直接结合群聊上下文发言',
    groupMentionBtnTitle: '在输入框中 @{name}',
    groupTypingStatus: '{name} 正在输入…',
    groupQueuedStatus: '排队第 {n} 位',
    groupWaitingList: '等待发言：{names}',
    groupQueueWillReply: '发送后将按顺序回复：',
    groupStopQueue: '停止回复',
    groupComposerPlaceholder: '输入消息，输入 @ 可点名角色依次接话…',
    groupComposerHint: '@ 点名 · Enter 发送 · Shift+Enter 换行',
    groupEmptyTitle: '开启多角色群聊',
    groupEmptySubtitle: '在下方抛一个问题或背景，输入 @ 点名任意角色开始讨论；回答完后再 @ 其他人，对方会结合群聊上下文接话。',
    groupEmptyPickStarter: '或直接点击成员开始：',
    groupInviteHint: '点名成员接话：',
    groupUserLabel: '用户',
    groupOtherSuffix: ' 的发言',
    groupContinuePrompt: '请结合当前群聊上下文，以你的角色视角接着发言、补充或给出你的判断。',
    groupSystemAddendum:
      '【群聊协作规则】你正在一个多角色群聊中。历史消息中标注了 `[用户]` 和 `[其他角色 的发言]`，请清楚区分谁说了什么，不要把自己当成其他角色，也不要在开头重复 `[角色名]` 前缀。请直接以你当前角色的视角自然接话、回应问题，或对前面成员的观点进行补充、质疑与落地建议。',
    groupCollapseMembers: '收起成员栏',
    groupExpandMembers: '展开成员栏',
    groupLatestBtn: '最新消息',
    groupSpokeCount: '已发言 {count} 次',
    groupNoEnabledMembers: '暂无在线群成员，请在右侧启用角色',
    groupRetryTurnTitle: '重新生成这条回复',
    groupStopTurnTitle: '停止生成',
    groupClearChatTip: '暂未 @ 成员，消息已发到群里',
    tokensLabel: 'tok',
    statsInput: '入 {n}',
    statsOutput: '出 {n}',
    statsReasoning: '思 {n}',
    preset_task_review_name: '上级任务拆解（默认）',
    preset_task_review_desc: '产品经理、架构师、测试工程师、技术总监、研发经理，全面拆解任务与向上沟通',
    preset_req_review_name: '需求评审团',
    preset_req_review_desc: '产品经理、系统架构师、交互设计师、测试专家、运营专家，多维把关新需求',
    preset_design_pk_name: '方案 PK 辩论',
    preset_design_pk_desc: '方案倡导者、反方挑刺官、务实落地派、安全合规官，快速暴露盲点',
    preset_incident_name: '线上故障排查',
    preset_incident_desc: '指挥官、SRE 运维、后端工程师、测试回归、对内对外沟通，加快止血与复盘',
    summarySystemPrompt:
      '你是一位冷静、客观、结构化的会议主持人。你会收到用户提出的问题以及多位 AI 角色各自的独立分析回复。请把所有角色的观点汇总成一份可直接用于决策与行动的简洁总结，严格使用以下 Markdown 结构：\n' +
      '## 核心结论\n用 2~3 句话概括整体判断与推荐方向。\n' +
      '## 共同共识\n- 列出各角色一致强调的关键点（最多 4 条）。\n' +
      '## 主要分歧与风险\n- 列出不同角色间的观点张力、权衡或被点出的风险（最多 4 条）。\n' +
      '## 建议行动项\n1. 按优先级列出接下来最应该做的 3~5 步（尽量注明对应角色/负责人）。',
  },
  en: {
    pluginTitle: 'Multi-Role Kanban',
    newChat: 'New Chat',
    unnamedRole: 'Untitled Role',
    emptyReply: '(No reply)',
    roleInitialFallback: 'R',
    historyChats: 'History',
    rolesCount: '{active}/{total} roles',
    rolesCountSimple: '{count} roles',
    layoutBoard: 'Board layout',
    layoutGrid: 'Grid',
    layoutGridTitle: 'Adaptive balanced grid layout',
    layoutColumns: 'Swimlanes',
    layoutColumnsTitle: 'Full-height horizontal swimlane layout',
    manageRolesHint: 'Manage roles in Settings',
    collapseSidebar: 'Collapse history sidebar',
    expandSidebar: 'Expand history sidebar',
    replying: 'Replying…',
    generating: 'Streaming',
    thinking: 'Thinking…',
    reasoningTitle: 'Reasoning',
    reasoningStreaming: 'Thinking…',
    turnsCount: '{count} turns',
    stoppedByUser: 'Generation stopped',
    stop: 'Stop',
    stopAll: 'Stop all',
    stopRoleTitle: 'Stop this role',
    stopAllTitle: 'Stop all running replies in this chat',
    retryLast: 'Retry last reply',
    zoomView: 'Expand view',
    close: 'Close',
    closeEsc: 'Close (Esc)',
    copyReply: 'Copy reply',
    copied: 'Copied',
    copyLabel: 'Copy',
    codeLabel: 'Code',
    wrapLabel: 'Wrap',
    unwrapLabel: 'No wrap',
    footnotesLabel: 'Footnotes',
    pin: 'Pin',
    unpin: 'Unpin',
    rename: 'Rename',
    deleteChat: 'Delete chat',
    deleteRole: 'Delete role',
    editRole: 'Edit role',
    addRole: 'Add role',
    enableRoleTitle: 'Click to enable this role',
    disableRoleTitle: 'Click to disable this role',
    dragOrderTitle: 'Drag to reorder roles',
    dragOrderShort: 'Drag to reorder',
    disabledRoles: 'Disabled ({count})',
    enableAll: 'Enable all',
    enableAllCount: 'Enable all ({count})',
    reopenRoleTitle: 'Click to re-enable "{name}"',
    viewRoleHistory: 'View reply history',
    viewRoleHistoryAria: 'View reply history for {name}',
    noRolesConfigured: 'No roles configured yet',
    allRolesDisabled: 'All roles are currently disabled',
    noRolesGuide: 'Go to Settings → Multi-Role Kanban to add roles before asking a question',
    allRolesDisabledGuide: 'Click any chip above to re-enable a role, or enable all at once',
    noMessagesYet: 'No messages yet',
    noPromptYet: 'No system prompt yet',
    scrollToBottom: 'Jump to bottom',
    followDefaultModel: 'Follow default ({label})',
    followDshDefaultModel: 'Follow DSH default model',
    followBoardModel: 'Follow board default model',
    selectBoardModelTitle: 'Choose a model for Multi-Role Kanban (does not change DSH main chat model)',
    agentChannelSuffix: ' (Agent channel, not recommended)',
    agentChannelPill: 'Agent channel may block replies; prefer a chat model',
    antigravityEmptyError:
      'antigravity is an Agent channel whose tool calls may be intercepted, leaving no text output. Switch to a chat model (e.g. deepseek / openai) above the composer or in role settings and retry.',
    emptyResponseError: 'Model returned no text (only reasoning or empty response). Please retry.',
    composerHint: 'Enter to send · Shift+Enter for newline',
    composerPlaceholderEmpty: 'Enable at least one role first',
    composerPlaceholder: 'Ask all {count} active roles at once…',
    send: 'Send',
    errorPrefix: 'Error: {message}',
    requestFailed: 'Request failed ({status}): {text}',
    streamReadFailed: 'Unable to read response stream',
    streamFailed: 'Streaming request failed',
    summarize: 'Synthesize',
    summarizeTitle: 'Generate a moderator synthesis from the latest replies of all roles',
    summarizing: 'Synthesizing…',
    summaryTitle: 'Moderator Synthesis',
    summaryRefresh: 'Regenerate',
    summaryDismiss: 'Hide',
    summaryDelete: 'Clear summary',
    summaryNeedReplies: 'At least 1 role needs a reply before synthesizing',
    summaryModeratorName: 'Moderator',
    exportMd: 'Export MD',
    exportMdTitle: 'Export the current session as Markdown',
    exportedOk: 'Exported Markdown',
    copiedMdOk: 'Copied Markdown to clipboard',
    roleDeletedUndo: 'Deleted role "{name}"',
    undo: 'Undo',
    sessionDeletedUndo: 'Deleted chat "{title}"',
    settingsTitle: 'Role Management',
    settingsSubtitle: 'Drag cards to reorder the board; edit to customize system prompts and per-role models',
    roleNameLabel: 'Role Name',
    roleNamePlaceholder: 'e.g., Principal Architect, Security Reviewer…',
    roleModelLabel: 'Model Override (optional)',
    roleModelHint: 'Leave blank to inherit the board default (lists only available DSH models)',
    roleModelUnavailable: 'Unavailable in DSH',
    roleModelInheritShort: 'Default',
    roleModelPickerTitle: 'Select a model for "{name}" (available DSH models only; blank inherits default)',
    roleModelCatalogEmpty: 'No DSH models loaded; restart DSH and retry',
    rolePromptChars: '{n} chars',
    roleEditPromptHint: 'Edit prompt',
    settingsFilterPlaceholder: 'Filter by role or model…',
    settingsStatActive: 'Active',
    settingsStatCustomModel: 'Custom models',
    settingsStatStorage: 'Storage',
    settingsModelRowLabel: 'Model',
    settingsNoMatch: 'No roles match your filter',
    rolePromptLabel: 'System Prompt',
    rolePromptPlaceholder: 'Describe this role’s perspective, framework, and output format…',
    roleResetPrompt: 'Reset to default prompt',
    roleCustomPromptBadge: 'Customized',
    rolePresetPromptBadge: 'Default template',
    roleModelOverrideBadge: 'Custom model',
    cancel: 'Cancel',
    save: 'Save',
    noRolesSettingsEmpty: 'No roles yet. Click "Add role" or load a preset pack to get started.',
    presetsBtn: 'Presets',
    presetsTitle: 'Preset Role Packs',
    presetsSubtitle: 'Quickly switch to curated role teams by appending or replacing current roles',
    presetAppend: 'Append',
    presetReplace: 'Replace',
    presetLoaded: 'Loaded preset "{name}"',
    importJson: 'Import',
    exportJson: 'Export',
    importJsonTitle: 'Import roles from a JSON file',
    exportJsonTitle: 'Export roles to a JSON file',
    importOk: 'Imported {count} roles',
    importInvalid: 'Invalid JSON format: expected an array of roles',
    resetDefaults: 'Reset defaults',
    resetDefaultsConfirm: 'Replace current roles with the 5 default roles? History stays intact but role IDs will reset.',
    confirmAction: 'Confirm reset',
    storageHost: 'Host Storage',
    storageLocal: 'Local Storage',
    storageSyncing: 'Syncing',
    storageHostTitle: 'Data is persisted to a DSH Host JSON file (no browser 5MB limit)',
    storageLocalTitle: 'Using browser localStorage (fallback when Host API is unavailable)',
    storageQuotaWarning: 'Browser localStorage quota exceeded; cache writes skipped (Host storage recommended)',
    languageLabel: 'Language',
    langAuto: 'Auto',
    langZh: '中文',
    langEn: 'English',
    deleteConfirmBtn: 'Confirm',
    cleanOrphansTip: '{count} orphan message entries from deleted roles',
    cleanOrphansBtn: 'Clean up',
    cleanOrphansDone: 'Cleaned up orphan history entries',
    modeRoundRobin: 'Round-Robin',
    modeGroupChat: 'Group Chat',
    modeRoundRobinTitle: 'Round-Robin mode: parallel role cards with independent contexts',
    modeGroupChatTitle: 'Group Chat mode: shared timeline with @mention serial replies',
    newRoundRobinChat: 'New Round-Robin',
    newGroupChat: 'New Group Chat',
    groupMembers: 'Members',
    groupMembersCount: '{active}/{total} online',
    groupOfflineMembers: 'Offline ({count})',
    groupDiscussAll: 'Round all',
    groupDiscussAllTitle: 'Have all online members speak in order using the shared group context',
    groupSpeakNow: 'Speak',
    groupSpeakNowTitle: 'Ask {name} to chime in based on the group chat context',
    groupMentionBtnTitle: 'Mention @{name} in composer',
    groupTypingStatus: '{name} is typing…',
    groupQueuedStatus: 'Queued #{n}',
    groupWaitingList: 'Waiting: {names}',
    groupQueueWillReply: 'Will reply in order: ',
    groupStopQueue: 'Stop queue',
    groupComposerPlaceholder: 'Write a message, type @ to mention roles in sequence…',
    groupComposerHint: '@ mention · Enter send · Shift+Enter newline',
    groupEmptyTitle: 'Start a Multi-Role Group Chat',
    groupEmptySubtitle: 'Share a topic below and @mention any role to start; mention others afterward and they will build on the shared conversation.',
    groupEmptyPickStarter: 'Or invite a member directly:',
    groupInviteHint: 'Invite to reply:',
    groupUserLabel: 'User',
    groupOtherSuffix: ' said',
    groupContinuePrompt: 'Please continue the group discussion from your role’s perspective, responding to the shared context above.',
    groupSystemAddendum:
      '[Group Chat Rules] You are participating in a multi-role group chat. History entries are tagged with `[User]` and `[OtherRole said]`. Keep speakers distinct, do not impersonate other roles, and do not prefix your reply with your own `[RoleName]` tag. Respond naturally from your role’s perspective—build on, challenge, or refine what was already said.',
    groupCollapseMembers: 'Collapse members',
    groupExpandMembers: 'Expand members',
    groupLatestBtn: 'Latest',
    groupSpokeCount: '{count} msgs',
    groupNoEnabledMembers: 'No online members. Enable a role on the right.',
    groupRetryTurnTitle: 'Regenerate this reply',
    groupStopTurnTitle: 'Stop generating',
    groupClearChatTip: 'No role @mentioned; posted to group',
    tokensLabel: 'tok',
    statsInput: 'in {n}',
    statsOutput: 'out {n}',
    statsReasoning: 'think {n}',
    preset_task_review_name: 'Task Breakdown (Default)',
    preset_task_review_desc: 'PM, Architect, QA, Tech Director, and Dev Manager for comprehensive task analysis',
    preset_req_review_name: 'Requirement Review',
    preset_req_review_desc: 'PM, Architect, UX Designer, QA Lead, and Ops Specialist for feature reviews',
    preset_design_pk_name: 'Design Debate (PK)',
    preset_design_pk_desc: 'Advocate, Devil’s Advocate, Pragmatist, and Security Reviewer to surface blind spots',
    preset_incident_name: 'Incident Triage',
    preset_incident_desc: 'Incident Commander, SRE, Backend Engineer, QA Regression, and Comms Lead',
    summarySystemPrompt:
      'You are a calm, objective, structured meeting moderator. You will receive the user’s question plus independent analyses from multiple AI roles. Synthesize them into a concise, decision-ready summary using this exact Markdown structure:\n' +
      '## Key Conclusion\n2–3 sentences capturing the overall judgment and recommended direction.\n' +
      '## Consensus\n- Up to 4 bullet points where roles agree.\n' +
      '## Divergences & Risks\n- Up to 4 bullet points highlighting tensions, trade-offs, or flagged risks.\n' +
      '## Recommended Actions\n1. 3–5 prioritized next steps (noting the owning role when helpful).',
  },
};

function readPreference() {
  try {
    if (typeof localStorage === 'undefined') return 'auto';
    const v = localStorage.getItem(LOCALE_KEY);
    return v === 'zh' || v === 'en' ? v : 'auto';
  } catch {
    return 'auto';
  }
}

let hostLocalePref = null;
let manualPref = readPreference();
const listeners = new Set();

function resolveSystemLocale() {
  if (hostLocalePref === 'zh' || hostLocalePref === 'en') return hostLocalePref;
  try {
    const lang = (typeof navigator !== 'undefined' && (navigator.language || navigator.userLanguage)) || 'zh';
    return String(lang).toLowerCase().startsWith('en') ? 'en' : 'zh';
  } catch {
    return 'zh';
  }
}

function getLocale() {
  return manualPref === 'zh' || manualPref === 'en' ? manualPref : resolveSystemLocale();
}

function getLocalePreference() {
  return manualPref;
}

function notify() {
  listeners.forEach((fn) => {
    try { fn(); } catch {}
  });
}

function setLocalePreference(pref) {
  const next = pref === 'zh' || pref === 'en' ? pref : 'auto';
  if (next === manualPref) return;
  manualPref = next;
  try {
    if (typeof localStorage !== 'undefined') {
      if (next === 'auto') localStorage.removeItem(LOCALE_KEY);
      else localStorage.setItem(LOCALE_KEY, next);
    }
  } catch {}
  notify();
}

function setHostLocale(pref) {
  const next = pref === 'zh' || pref === 'en' ? pref : null;
  if (next === hostLocalePref) return;
  hostLocalePref = next;
  if (manualPref === 'auto') notify();
}

function subscribeLocale(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function t(key, vars) {
  const locale = getLocale();
  const table = MESSAGES[locale] || MESSAGES.zh;
  let str = table[key];
  if (str === undefined) str = MESSAGES.zh[key];
  if (str === undefined) return key;
  if (vars && typeof vars === 'object') {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return str;
}

const markdownLabelsCache = Object.create(null);
function getMarkdownLabels() {
  const locale = getLocale();
  if (!markdownLabelsCache[locale]) {
    markdownLabelsCache[locale] = {
      code: {
        copyLabel: t('copyLabel'),
        copiedLabel: t('copied'),
        toolbarLabels: {
          codeLabel: t('codeLabel'),
          wrapLabel: t('wrapLabel'),
          unwrapLabel: t('unwrapLabel'),
        },
      },
      footnotes: t('footnotesLabel'),
    };
  }
  return markdownLabelsCache[locale];
}

module.exports = {
  MESSAGES,
  getLocale,
  getLocalePreference,
  setLocalePreference,
  setHostLocale,
  subscribeLocale,
  t,
  getMarkdownLabels,
};
