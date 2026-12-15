'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { buildChromeArgs } = require('../scripts/render_share_image.js');

test('share screenshot keeps Chrome compositing enabled to avoid black tiles', () => {
  const args = buildChromeArgs('/tmp/share.html', '/tmp/share.png');
  assert.ok(args.includes('--headless=new'));
  assert.ok(args.includes('--window-size=900,1200'));
  assert.ok(args.includes('--screenshot=/tmp/share.png'));
  assert.equal(args.includes('--disable-gpu'), false);
  assert.match(args.at(-1), /^file:\/\//);
});
