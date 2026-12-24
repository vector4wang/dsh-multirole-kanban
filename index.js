import { createAskHandler, createModelHandler } from './src/host/ask.js';
import { createStateStore } from './src/host/storage.js';

export function apply(ctx) {
  ctx.inject(['webServer', 'llm', 'agentDefaultModel'], (scope) => {
    const webServer = scope.get('webServer');
    const llm = scope.get('llm');
    const agentDefaultModel = scope.get('agentDefaultModel');

    const askHandler = createAskHandler({ llm, agentDefaultModel });
    const modelHandler = createModelHandler({ llm, agentDefaultModel });
    const stateStore = createStateStore();

    const disposeAsk = webServer.register({
      kind: 'exact',
      path: '/api/multirole-kanban/ask',
      handler: askHandler,
    });
    const disposeModel = webServer.register({
      kind: 'exact',
      path: '/api/multirole-kanban/model',
      handler: modelHandler,
    });
    const disposeState = webServer.register({
      kind: 'exact',
      path: '/api/multirole-kanban/state',
      handler: stateStore.handler,
    });

    return () => {
      disposeAsk?.();
      disposeModel?.();
      disposeState?.();
    };
  });
}
