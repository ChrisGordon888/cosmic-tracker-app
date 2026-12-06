const { GraphQLError, Kind } = require('graphql');

// Structural bounds, not a resolver-cost model or a distributed rate limiter.
const limits = Object.freeze({ depth: 20, fields: 1000, tokens: 15000, body: '256kb' });
function requestBudgetRule(context) {
  return { Document(document) {
    const fragments = new Map(document.definitions.filter(d => d.kind === Kind.FRAGMENT_DEFINITION).map(d => [d.name.value, d]));
    for (const operation of document.definitions.filter(d => d.kind === Kind.OPERATION_DEFINITION)) {
      let fields = 0;
      let failed = false;
      function walk(set, depth, active) {
        if (!set || failed) return;
        for (const node of set.selections) {
          if (failed) return;
          if (node.kind === Kind.FIELD) {
            fields++;
            if (fields > limits.fields || depth > limits.depth) { failed = true; return; }
            walk(node.selectionSet, depth + 1, active);
          } else if (node.kind === Kind.INLINE_FRAGMENT) walk(node.selectionSet, depth, active);
          else {
            const name = node.name.value;
            if (active.has(name)) { failed = true; return; }
            const fragment = fragments.get(name);
            if (fragment) walk(fragment.selectionSet, depth, new Set([...active, name]));
          }
        }
      }
      walk(operation.selectionSet, 1, new Set());
      if (failed) context.reportError(new GraphQLError('Query exceeds the supported request budget.', { extensions: { code: 'GRAPHQL_VALIDATION_FAILED' } }));
    }
  } };
}
module.exports = { limits, requestBudgetRule };
