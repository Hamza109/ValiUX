module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: '.',
  testRegex: 'test/.*\\.spec\\.ts$',
  collectCoverageFrom: [
    'src/classifiers/**/*.ts',
    'src/resolvers/**/*.ts',
    'src/interactive.classifier.ts',
    'src/navigation.classifier.ts',
    'src/utils/**/*.ts',
    'src/adapters/**/*.ts',
  ],
};
