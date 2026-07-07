module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: '.',
  testRegex: 'test/.*\\.spec\\.ts$',
  collectCoverageFrom: [
    'src/validators/**/*.ts',
    'src/utils/**/*.ts',
    'src/orchestrator/**/*.ts',
    'src/config/**/*.ts',
    '!src/**/*.d.ts',
  ],
};
