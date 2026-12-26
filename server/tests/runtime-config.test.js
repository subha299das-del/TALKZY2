'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { DEFAULT_RUNTIME_CONFIG, validateRuntimeConfig } = require('../runtime-config-routes');

function validConfig() {
  return {
    ...JSON.parse(JSON.stringify(DEFAULT_RUNTIME_CONFIG)),
    featureFlags: { rooms: true, greedy: false },
    theme: { primary: '#7C5CFC' },
    screens: {
      home: {
        type: 'Screen',
        props: {},
        children: [
          { type: 'Text', props: { text: 'Talk. Connect. Belong.' } },
          { type: 'Button', props: { label: 'Open rooms', route: 'rooms' } }
        ]
      }
    },
    navigation: [{ id: 'home', label: 'Home', screen: 'home', visible: true }],
    assets: {
      logo: { url: 'https://cdn.example.invalid/talkzy/logo.png', type: 'image' }
    },
    business: { walletHistoryLimit: 7000 }
  };
}

test('default runtime config is valid and starts with no remote screens', () => {
  assert.deepEqual(validateRuntimeConfig(DEFAULT_RUNTIME_CONFIG), DEFAULT_RUNTIME_CONFIG);
});

test('validates allow-listed server-authored screen trees', () => {
  const result = validateRuntimeConfig(validConfig());
  assert.equal(result.screens.home.children.length, 2);
});

test('rejects unknown root keys and arbitrary component types', () => {
  const config = validConfig();
  config.remoteJavascript = 'alert(1)';
  assert.throws(() => validateRuntimeConfig(config), /Unsupported runtime configuration field/);

  const second = validConfig();
  second.screens.home.children[0].type = 'WebView';
  assert.throws(() => validateRuntimeConfig(second), /Unknown screen component/);
});

test('rejects executable or unregistered component properties', () => {
  const config = validConfig();
  config.screens.home.children[0].props.onPress = 'fetch(secret)';
  assert.throws(() => validateRuntimeConfig(config), /Unsupported Text property/);
});

test('rejects navigation entries pointing to missing screens', () => {
  const config = validConfig();
  config.navigation[0].screen = 'missing';
  assert.throws(() => validateRuntimeConfig(config), /existing screen/);
});

test('rejects non-HTTPS or unsupported dynamic assets', () => {
  const config = validConfig();
  config.assets.logo.url = 'http://example.invalid/logo.png';
  assert.throws(() => validateRuntimeConfig(config), /HTTPS URL/);
});

test('rejects unsupported schema versions and oversized layouts', () => {
  const config = validConfig();
  config.schemaVersion = 2;
  assert.throws(() => validateRuntimeConfig(config), /schema version/);

  const large = validConfig();
  large.screens.home.children = Array.from({ length: 301 }, () => ({ type: 'Text', props: { text: 'x' } }));
  assert.throws(() => validateRuntimeConfig(large), /300 components/);
});
