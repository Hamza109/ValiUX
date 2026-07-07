module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testRegex: '.*\\.spec\\.ts$',
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  collectCoverageFrom: ['src/**/*.ts', '!src/main.ts', '!src/scripts/**'],
  coverageDirectory: './coverage',
  testEnvironment: 'node',
  moduleNameMapper: {
    '^@ux-validator/shared-types$': '<rootDir>/../../packages/shared-types/src/index.ts',
    '^@ux-validator/figma-connector$': '<rootDir>/../../packages/figma-connector/src/index.ts',
  },
};
