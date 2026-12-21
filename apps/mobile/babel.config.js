module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      [
        'module-resolver',
        {
          root: ['./src'],
          alias: {
            '@': './src',
            '@i18n': '../../packages/i18n',
            '@shared/types': '../../packages/types',
          },
        },
      ],
      'react-native-reanimated/plugin',
    ],
  };
};
