import type { AppState } from "@/lib/types";

/**
 * Hasil pembacaan workspace read-only dari satu baris DB (murni, tanpa I/O):
 * state/revisi dikembalikan persis seperti tersimpan — tidak ada bootstrap,
 * materialisasi, atau penulisan apa pun di jalur read-only. Baris kosong
 * berarti workspace belum diinisialisasi jalur berwenang.
 */
export type ReadonlyWorkspaceResult =
  | { ok: true; state: AppState; revision: number }
  | { ok: false; status: 503; error: string };

export function readonlyWorkspaceResult(
  row: { state: AppState; revision: number } | undefined,
): ReadonlyWorkspaceResult {
  if (!row) {
    return { ok: false, status: 503, error: "Workspace belum diinisialisasi." };
  }
  return { ok: true, state: row.state, revision: row.revision };
}
