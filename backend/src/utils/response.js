// One response format for the whole API.
//   success:  { ...data }   (lists: { data, pagination })
//   failure:  { errors: ['...'], message: '...' }   with a matching HTTP status code
const bad = (res, msg, code = 400) => {
  const errors = [].concat(msg);
  return res.status(code).json({ errors, message: errors[0] });
};

// Lets async route handlers throw: the error goes to the central error handler.
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

module.exports = { bad, wrap };
