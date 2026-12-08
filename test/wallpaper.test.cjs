const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const HASH = 'b4059a5e8f81d93da2910d16349a5847';
const mediaUrl = (extension = 'mp4', host = 'media.example.com') =>
  `https://${host}/data/b4/05/${HASH}.${extension}`;

function createWallpaper() {
  const calls = [];
  const video = { load: () => calls.push(['load']) };
  const context = vm.createContext({
    console: { log() {}, error() {} },
    URL,
    window: {},
    document: { getElementById: () => video },
    appInfo: {},
    E6Api_: class {},
    WalltakerApi_: class {},
    settings: {
      reactPacks: [], background_opacity: '1', volume: '1',
      background_color: '0 0 0', textColor: '1 1 1',
      autoplay: 'true', loop: 'true',
    },
    areas: [],
    $: (selector) => ({
      insertBefore() {},
      attr: (...args) => calls.push(['attr', selector, ...args]),
      html: (...args) => calls.push(['html', selector, ...args]),
    }),
  });
  for (const file of ['js/appState.js', 'js/script.js']) {
    vm.runInContext(readFileSync(join(__dirname, '..', file), 'utf8'), context);
  }
  vm.runInContext(`
    SetVisible = () => {};
    SetHidden = () => {};
    preloadImage = (url) => recordedPreloads.push(url);
    NewPost_ProcessSetBy = (_, data) => { appState.lastSetBy = data.set_by; };
    NewPost_ProcessSetterData = () => {};
    NewPost_ProcessReactionButtons = () => {};
    NewPost_ProcessCurrentResponse = () => {};
    NewPost_ProcessE6 = () => {};
    setEvents = () => {};
    watchSetterUser = () => {};
    e6_Update = () => {};
  `, context);
  context.recordedPreloads = [];
  return { context, calls, video, run: (code) => vm.runInContext(code, context) };
}

test('same image or video hash skips reapplying across hosts and query strings', () => {
  for (const extension of ['jpg', 'gif', 'mp4', 'webm']) {
    const { context, calls } = createWallpaper();
    context.UpdatePostUrl(mediaUrl(extension));
    const applied = calls.length;
    context.UpdatePostUrl(`${mediaUrl(extension, 'proxy.example.com')}?token=new#media`);
    assert.equal(calls.length, applied);
    assert.equal(context.recordedPreloads.length, ['jpg', 'gif'].includes(extension) ? 1 : 0);
    context.UpdatePostUrl(mediaUrl(extension).replace(HASH, 'a'.repeat(32)));
    assert.ok(calls.length > applied);
  }
});

test('formats and derivatives of the same post remain distinct', () => {
  const { context } = createWallpaper();
  const original = context.GetMediaKey(mediaUrl('jpg'));
  assert.notEqual(original, context.GetMediaKey(mediaUrl('mp4')));
  assert.notEqual(original, context.GetMediaKey(mediaUrl('jpg').replace('/data/', '/data/sample/')));
  assert.notEqual(original, context.GetMediaKey(mediaUrl('jpg').replace('/data/', '/data/preview/')));
  assert.equal(original, context.GetMediaKey(mediaUrl('jpg').replace(HASH, HASH.toUpperCase())));
});

test('unhashed URLs use exact URL matching and clearing resets deduplication', () => {
  const { context, calls } = createWallpaper();
  const url = 'https://example.com/wallpaper.jpg';
  context.UpdatePostUrl(url);
  const applied = calls.length;
  context.UpdatePostUrl(url);
  assert.equal(calls.length, applied);
  context.UpdatePostUrl(`${url}?version=2`);
  assert.ok(calls.length > applied);
  context.UpdatePostUrl('');
  const cleared = calls.length;
  context.UpdatePostUrl(`${url}?version=2`);
  assert.ok(calls.length > cleared);
});

test('metadata and forced settings updates preserve the video source and playback', () => {
  const { context, calls, run } = createWallpaper();
  const url = `${mediaUrl()}?token=old`;
  const post = { post_url_backup: url, set_by: 'alice', response_text: '', response_type: '' };
  context.setNewPost(post);
  calls.length = 0;
  context.setNewPost({ ...post, response_text: 'Thanks!' });
  assert.equal(run('appState.lastResponseText'), 'Thanks!');
  context.setNewPost({ ...post, set_by: 'bob' });
  assert.equal(run('appState.lastSetBy'), 'bob');
  const nextUrl = `${mediaUrl('mp4', 'proxy.example.com')}?token=new`;
  context.setNewPost({ ...post, post_url_backup: nextUrl });
  assert.equal(run('appState.lastUrl'), nextUrl);
  assert.equal(run('appState.currentMediaUrl'), url);
  run('appState.overrideUpdate = true');
  context.setNewPost({ ...post, post_url_backup: nextUrl });
  assert.equal(run('appState.overrideUpdate'), false);
  assert.equal(calls.filter(([kind]) => kind === 'attr' || kind === 'load').length, 0);
  assert.ok(calls.some(([kind, selector, css]) =>
    kind === 'html' && selector === '#dynCSS' && css.includes(`content: url(${url})`)));
});

test('video settings still apply without calling load', () => {
  const { context, video, calls } = createWallpaper();
  context.SetVideoSettings(video);
  assert.equal(video.volume, 1);
  assert.equal(video.autoplay, true);
  assert.equal(video.loop, true);
  assert.equal(calls.length, 0);
});
