const assert = require('node:assert/strict');
// Apollo 5 places GraphQL results in body.singleResult. Keep existing contract
// assertions, but supply request context through the supported per-operation API.
async function executeGraphQL(server, request, contextValue = {}) {
  const response = await server.executeOperation(request, { contextValue });
  assert.equal(response.body.kind, 'single');
  return { ...response.body.singleResult, http: response.http };
}
module.exports = { executeGraphQL };
