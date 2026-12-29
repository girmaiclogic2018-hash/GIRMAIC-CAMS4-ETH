import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bytesToBase64,
  bytesToHex,
  base64ToBytes,
  sha256Hex,
  buildSignedAuditBlock,
  verifyAuditChain,
} from '../src/lib/crypto';

test('hex and base64 helpers preserve byte values', () => {
  const bytes = new Uint8Array([0, 1, 127, 128, 255]);
  assert.equal(bytesToHex(bytes), '00017f80ff');
  assert.deepEqual(base64ToBytes(bytesToBase64(bytes)), bytes);
});

test('SHA-256 returns the known digest for a fixed input', async () => {
  assert.equal(
    await sha256Hex('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
  );
});

test('signed audit chain verifies and detects changed content', async () => {
  const first = await buildSignedAuditBlock({
    index: 0,
    blockId: 'test-block-0',
    timestampIso: '2026-12-29T00:00:00.000Z',
    eventType: 'CHECK_IN_COMMITTED',
    actorNodeId: 'test-node',
    summary: 'Synthetic test event',
    complianceRef: 'TEST-ONLY',
    prevHash: '0'.repeat(64),
  });

  const second = await buildSignedAuditBlock({
    index: 1,
    blockId: 'test-block-1',
    timestampIso: '2026-12-29T00:01:00.000Z',
    eventType: 'CHECK_OUT_COMMITTED',
    actorNodeId: 'test-node',
    summary: 'Second synthetic test event',
    complianceRef: 'TEST-ONLY',
    prevHash: first.currentHash,
  });

  const valid = await verifyAuditChain([first, second]);
  assert.equal(valid.valid, true);
  assert.equal(valid.checkedBlocks, 2);

  const tampered = { ...second, summary: 'Changed after signing' };
  const invalid = await verifyAuditChain([first, tampered]);
  assert.equal(invalid.valid, false);
  assert.equal(invalid.brokenIndex, 1);
});

test('audit verifier rejects a missing or reordered chain index', async () => {
  const block = await buildSignedAuditBlock({
    index: 1,
    blockId: 'test-block-1',
    timestampIso: '2026-12-29T00:01:00.000Z',
    eventType: 'CHECK_IN_COMMITTED',
    actorNodeId: 'test-node',
    summary: 'Synthetic test event',
    complianceRef: 'TEST-ONLY',
    prevHash: '0'.repeat(64),
  });

  const result = await verifyAuditChain([block]);
  assert.equal(result.valid, false);
  assert.equal(result.brokenIndex, 1);
});
