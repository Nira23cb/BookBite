module.exports = {
  JWT_SECRET: process.env.JWT_SECRET || 'dev-only-secret-change-me',
  JWT_EXPIRES_IN: '7d',
  // A reservation blocks its table for this many minutes
  SLOT_MINUTES: 120,
};
