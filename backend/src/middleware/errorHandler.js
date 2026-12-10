// Central error handling: one place formats unexpected errors. Details go to the server log, never to the client.
const { bad } = require('../utils/response');

const apiNotFound = (req, res) => bad(res, 'API route not found', 404);

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  console.error('  ! ' + err.message);
  if (res.headersSent) return next(err);
  if (err.type === 'entity.too.large') return bad(res, 'Data is too large', 400);
  return bad(res, 'Something went wrong', err.statusCode || 500);
}

module.exports = { apiNotFound, errorHandler };
