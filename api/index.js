// Vercel serverless function: all /api/* requests are rewritten here (see vercel.json).
// The backend is compiled to backend/dist by the build command before functions are bundled.
module.exports = require('../backend/dist/serverless.js').default;
