// After every successful change (POST / PUT / PATCH / DELETE) tell the connected browsers which data changed,
// so their screens update at once without a refresh. Controllers do not need to know about this.
const { publish } = require('../services/eventBus');

const RULES = [
  [/^(POST) \/auth\/(signup|login)$/, ['users', 'stats', 'log']],
  [/^(PUT|DELETE|POST) \/auth\/(profile|account|password)/, ['users', 'stats', 'log']],
  [/^(POST|PUT|DELETE) \/admin\/users/, ['users', 'stats', 'log']],
  [/^(POST|PUT|DELETE) \/admin\/careers/, ['careers', 'catalog', 'stats', 'log']],
  [/^(POST|PUT|DELETE) \/admin\/questions/, ['questions', 'catalog', 'stats', 'log']],
  [/^(PUT) \/admin\/mentor-requests/, ['mentor', 'stats', 'log']],
  [/^(POST) \/cc\/mentor-requests/, ['mentor', 'stats', 'log']],
  [/^(DELETE) \/admin\/portfolios/, ['portfolios', 'stats', 'log']],
  [/^(POST) \/portfolios$/, ['portfolios', 'stats']],
  [/^(PUT|DELETE) \/p\/[^/]+$/, ['portfolios', 'stats']],
];

module.exports = (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const action = `${req.method} ${req.path}`; // read now: Express changes req.url again once the middleware chain has finished
  res.on('finish', () => {
    if (res.statusCode >= 400) return;
    const rule = RULES.find(([re]) => re.test(action));
    if (rule) publish(rule[1]);
  });
  next();
};