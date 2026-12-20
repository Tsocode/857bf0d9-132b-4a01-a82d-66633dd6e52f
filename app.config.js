const TEST_IOS_ADMOB_APP_ID = 'ca-app-pub-3940256099942544~1458002511';
const TEST_ANDROID_ADMOB_APP_ID = 'ca-app-pub-3940256099942544~3347511713';

module.exports = ({ config }) => {
  const adsProductionRequested = process.env.EXPO_PUBLIC_ADS_PRODUCTION === 'true';
  const iosAppId = process.env.EXPO_PUBLIC_ADMOB_IOS_APP_ID || TEST_IOS_ADMOB_APP_ID;
  const androidAppId = process.env.EXPO_PUBLIC_ADMOB_ANDROID_APP_ID || TEST_ANDROID_ADMOB_APP_ID;
  if (adsProductionRequested && (iosAppId === TEST_IOS_ADMOB_APP_ID || androidAppId === TEST_ANDROID_ADMOB_APP_ID)) {
    throw new Error('Production ads require real AdMob app IDs for both iOS and Android.');
  }
  const plugins = (config.plugins || []).map((plugin) => {
    if (!Array.isArray(plugin) || plugin[0] !== 'react-native-google-mobile-ads') return plugin;
    return [plugin[0], { ...plugin[1], iosAppId, androidAppId, delayAppMeasurementInit: true }];
  });
  return { ...config, plugins };
};
