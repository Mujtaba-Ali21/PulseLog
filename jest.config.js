const rnPreset = require('@react-native/jest-preset');

module.exports = {
  ...rnPreset,
  transform: {
    '^.+\\.(js|jsx|ts|tsx)$': require.resolve('babel-jest'),
    ...rnPreset.transform,
  },
};
