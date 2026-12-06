import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultStatus } from '../../skills/review/scripts/lib/status.mjs';

const READY = { isDraft: false, mergeable: 'MERGEABLE', checks: ['SUCCESS'], reviewDecision: '' };

test('a clean pull request is ready', () => {
  assert.equal(defaultStatus(READY).held, null);
});

test('holds a pull request for the first reason GitHub gives', () => {
  assert.equal(defaultStatus({ ...READY, isDraft: true, mergeable: 'CONFLICTING' }).held, 'draft');
  assert.equal(defaultStatus({ ...READY, mergeable: 'CONFLICTING' }).held, 'conflicts');
  assert.equal(defaultStatus({ ...READY, checks: ['SUCCESS', 'FAILURE'] }).held, 'checks failing');
  assert.equal(defaultStatus({ ...READY, reviewDecision: 'CHANGES_REQUESTED' }).held, 'changes requested');
});

test('running or skipped checks do not hold a pull request', () => {
  assert.equal(defaultStatus({ ...READY, checks: ['PENDING', 'SKIPPED', 'NEUTRAL'] }).held, null);
});
