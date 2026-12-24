const React = require('react');
const { loadModelCatalog } = require('./api.cjs');
const { getLocale, setHostLocale, subscribeLocale } = require('./i18n.cjs');
const { getStore } = require('./store.cjs');

let hostRemote = null;
const remoteListeners = new Set();

function setHostRemote(remote) {
  hostRemote = remote;
  remoteListeners.forEach((fn) => {
    try { fn(); } catch {}
  });
}

function useKanbanState() {
  const store = getStore();
  const [snap, setSnap] = React.useState(() => store.getSnapshot());
  React.useEffect(() => {
    // Sync immediately in case state changed before effect mounted
    setSnap(store.getSnapshot());
    const unsub = store.subscribe(() => setSnap(store.getSnapshot()));
    store.hydrateFromHost();
    return unsub;
  }, [store]);
  return [snap, store];
}

function useLocale() {
  const [locale, setLocale] = React.useState(getLocale);
  React.useEffect(() => {
    setLocale(getLocale());
    return subscribeLocale(() => setLocale(getLocale()));
  }, []);
  return locale;
}

function useModelCatalog() {
  const [catalogGroups, setCatalogGroups] = React.useState([]);
  const [modelInfo, setModelInfo] = React.useState(null);

  React.useEffect(() => {
    let cancelled = false;
    async function refresh() {
      const { groups, defaultModel, hostLocale } = await loadModelCatalog(hostRemote);
      if (cancelled) return;
      if (hostLocale) setHostLocale(hostLocale);
      if (groups.length > 0) setCatalogGroups(groups);
      if (defaultModel) setModelInfo(defaultModel);
    }
    refresh();
    remoteListeners.add(refresh);
    window.addEventListener('focus', refresh);
    return () => {
      cancelled = true;
      remoteListeners.delete(refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  return { catalogGroups, modelInfo };
}

module.exports = {
  setHostRemote,
  useKanbanState,
  useLocale,
  useModelCatalog,
};
