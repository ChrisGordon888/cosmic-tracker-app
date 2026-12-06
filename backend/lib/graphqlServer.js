const { ApolloServer } = require('@apollo/server');
const { expressMiddleware } = require('@as-integrations/express4');
const express = require('express');
const { limits, requestBudgetRule } = require('./graphqlRequestLimits');

function createGraphQLServer({ typeDefs, resolvers }) {
  return new ApolloServer({
    typeDefs, resolvers,
    cache: 'bounded',
    csrfPrevention: true,
    allowBatchedHttpRequests: false,
    includeStacktraceInErrorResponses: false,
    parseOptions: { maxTokens: limits.tokens },
    validationRules: [requestBudgetRule],
  });
}

// Mounted after service/commerce raw webhook routes. CORS is handled once by
// the application's existing origin allowlist, not an adapter wildcard default.
function mountGraphQL(app, server, context) {
  app.use('/graphql', express.json({ limit: limits.body }), expressMiddleware(server, { context }));
  app.use('/graphql', (error, req, res, next) => {
    if (res.headersSent) return next(error);
    const status = error.type === 'entity.too.large' ? 413 : error.type === 'entity.parse.failed' ? 400 : 500;
    res.status(status).json({ errors: [{ message: status === 413 ? 'GraphQL request is too large.' : 'GraphQL request could not be processed.' }] });
  });
}
module.exports = { createGraphQLServer, mountGraphQL };
