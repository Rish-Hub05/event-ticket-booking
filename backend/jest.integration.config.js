/**
 * Integration suite: runs the real Mongoose repositories against a
 * MongoDB instance started by mongodb-memory-server.
 */
/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests/integration'],
  testTimeout: 60000,
};
