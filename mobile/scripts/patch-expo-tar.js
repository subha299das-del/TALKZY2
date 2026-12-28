const fs = require('fs');
const path = require('path');

const file = path.join(
  __dirname,
  '..',
  'node_modules',
  'expo',
  'node_modules',
  '@expo',
  'cli',
  'build',
  'src',
  'utils',
  'npm.js'
);

if (!fs.existsSync(file)) {
  throw new Error('Expo CLI npm utility not found: ' + file);
}

let source = fs.readFileSync(file, 'utf8');
if (source.includes('input: archive')) {
  console.log('Expo CLI tar 8 compatibility patch is already applied.');
  process.exit(0);
}

const fn = source.indexOf('async function extractNpmTarballAsync(');
if (fn < 0) {
  throw new Error('Expo CLI tar extraction function was not found');
}

const close = source.indexOf(String.fromCharCode(10) + '}', fn);
if (close < 0) {
  throw new Error('Could not locate Expo CLI tar extraction function end');
}

const replacement = `async function extractNpmTarballAsync(stream, props) {
  const { cwd, strip, name, fileList = [], filter } = props;
  await require('./dir').ensureDirectoryAsync(cwd);
  const chunks = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  const archive = Buffer.concat(chunks);
  const digest = require('crypto')
    .createHash(props.checksumAlgorithm ?? 'md5')
    .update(archive)
    .digest('hex');
  await require('tar').extract(
    { input: archive, cwd, filter,
      onEntry: require('./createFileTransform').createEntryResolver(name),
      strip: strip ?? 1 },
    fileList
  );
  return digest;
}`;

source = source.slice(0, fn) + replacement + source.slice(close + 2);
fs.writeFileSync(file, source);

const verified = fs.readFileSync(file, 'utf8');
if (!verified.includes('input: archive')) {
  throw new Error('Expo CLI tar 8 compatibility patch verification failed');
}

console.log('Patched Expo CLI tar extraction for tar 8.');
