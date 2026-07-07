module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: '.',
  testRegex: 'test/.*\\.spec\\.ts$',
  collectCoverageFrom: [
    'src/extractors/**/*.ts',
    'src/adapters/**/*.ts',
    'src/mappers/**/*.ts',
    'src/resolvers/**/*.ts',
  ],
};
