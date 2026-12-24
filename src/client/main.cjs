const React = require('react');
const h = React.createElement;
const { PANEL_ID } = require('./constants.cjs');
const { setHostRemote, useKanbanState, useLocale } = require('./hooks.cjs');
const { t } = require('./i18n.cjs');
const { PanelIcon } = require('./components/common.cjs');
const { MultiRoleKanbanPanel } = require('./components/KanbanPanel.cjs');
const { RoleSettingsView } = require('./components/RoleSettingsView.cjs');

function PluginSummaryCount() {
  useLocale();
  const [snap] = useKanbanState();
  return h('span', null, t('rolesCountSimple', { count: snap.roles.length }));
}

function PluginSettings({ view }) {
  if (view === 'summary') {
    return h(PluginSummaryCount);
  }
  return h(RoleSettingsView);
}

module.exports = {
  inject: ['slots', 'layout'],
  apply(ctx) {
    ctx.inject(['remote'], (scope) => {
      setHostRemote(scope.get('remote'));
    });

    ctx.slots.inject('main', () => ctx.slots.register({
      name: 'main',
      key: PANEL_ID,
    }, MultiRoleKanbanPanel));

    ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
      name: 'sidebar.panellist',
      id: PANEL_ID,
      order: 15,
      label: t('pluginTitle'),
    }, PanelIcon));

    ctx.slots.inject('settings.section', () => ctx.slots.register({
      name: 'settings.section',
      id: PANEL_ID,
      order: 55,
      label: t('pluginTitle'),
    }, RoleSettingsView));

    ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
      name: 'settings.section.icon',
      id: PANEL_ID,
      order: 55,
      label: t('pluginTitle'),
    }, PanelIcon));

    ctx.slots.inject('plugins.row.config', () => ctx.slots.register({
      name: 'plugins.row.config',
      key: `@vector4wang/dsh-multirole-kanban#${PANEL_ID}`,
    }, PluginSettings));
  },
};
