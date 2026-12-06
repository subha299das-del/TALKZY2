const { withAndroidStyles } = require('@expo/config-plugins');

module.exports = function withDisableAndroidForceDark(config) {
  return withAndroidStyles(config, config => {
    const styles = config.modResults;
    const appTheme = (styles.resources.style || []).find(style => style.$?.name === 'AppTheme');
    if (!appTheme) {
      throw new Error('Could not find AppTheme while applying Android force-dark opt-out.');
    }
    appTheme.item = appTheme.item || [];
    const forceDark = appTheme.item.find(item => item.$?.name === 'android:forceDarkAllowed');
    if (forceDark) {
      forceDark._ = 'false';
    } else {
      appTheme.item.push({ $: { name: 'android:forceDarkAllowed' }, _: 'false' });
    }
    return config;
  });
};
