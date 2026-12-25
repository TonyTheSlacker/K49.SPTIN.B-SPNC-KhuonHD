const { createApiHandler } = require('../backend/app');

const handler = createApiHandler();

module.exports = async (req, res) => {
  return handler(req, res);
};
