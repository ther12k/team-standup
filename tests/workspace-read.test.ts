import test from "node:test";
import assert from "node:assert/strict";
import { readonlyWorkspaceResult } from "../src/lib/workspace-read";
import type { AppState } from "../src/lib/types";

const base = {
  version: 1, members: [], tasks: [], entries: [], imports: [],
} as unknown as AppState;

test("baris kosong → 503 belum diinisialisasi, tanpa bootstrap", () => {
  const result = readonlyWorkspaceResult(undefined);
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.status, 503);
});

test("baris lama tanpa divisionReports → state/revisi persis, tanpa materialisasi", () => {
  const row = { state: { ...base }, revision: 7 };
  const result = readonlyWorkspaceResult(row);
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.state, row.state);
    assert.equal(result.revision, 7);
    assert.equal(result.state.divisionReports, undefined);
  }
});

test("baris normal → state/revisi persis", () => {
  const state = { ...base, divisionReports: [] } as AppState;
  const result = readonlyWorkspaceResult({ state, revision: 42 });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.state, state);
    assert.equal(result.revision, 42);
  }
});

import { nextResetRevision } from "../src/lib/workspace-read";

test("revisi reset monotonik: tidak ulang dari 1", () => {
  assert.equal(nextResetRevision(undefined), 1);
  assert.equal(nextResetRevision({ revision: 1 }), 2);
  assert.equal(nextResetRevision({ revision: 41 }), 42);
});
