/**
 * Fast test suite: domain services and HTTP API, wired to in-memory
 * repository fakes so business rules are tested without a database.
 */
/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testPathIgnorePatterns: ['/integration/'],
  collectCoverageFrom: ['src/**/*.ts', '!src/server.ts', '!src/scripts/**', '!src/infrastructure/mongo/**'],
  coverageReporters: ['text', 'text-summary', 'lcov'],
};
