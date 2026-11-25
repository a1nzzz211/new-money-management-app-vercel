import { afterEach, describe, expect, it, vi } from "vitest";
import { actionFailure } from "@/lib/actions/action-error";
import { isKnownActionMessage, localizeActionError } from "@/lib/i18n/action-errors";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("isKnownActionMessage", () => {
  it("recognises app-authored guard messages", () => {
    expect(isKnownActionMessage("Anggaran tidak ditemukan")).toBe(true);
    expect(isKnownActionMessage("Rekening tabungan tidak ditemukan")).toBe(true);
  });

  it("rejects database internals", () => {
    expect(isKnownActionMessage('duplicate key value violates unique constraint "categories_user_kind_name_key"')).toBe(false);
  });

  it("recognises RPC payment guards", () => {
    expect(isKnownActionMessage("Nominal pembayaran melebihi sisa hutang/tagihan")).toBe(true);
  });

  it("pins the savings account verification error translation", () => {
    expect(isKnownActionMessage("Gagal memverifikasi rekening tabungan")).toBe(true);
    expect(localizeActionError("Gagal memverifikasi rekening tabungan", "en")).toBe(
      "Failed to verify the savings account",
    );
  });
});

describe("actionFailure", () => {
  it("passes a known guard message through and translates it", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(actionFailure("payDebt", { message: "Hutang/tagihan sudah lunas", code: "P0001" }, "Gagal memproses pembayaran"))
      .toEqual({ ok: false, error: "Hutang/tagihan sudah lunas" });
    expect(localizeActionError("Hutang/tagihan sudah lunas", "en")).toBe("The debt/receivable is already paid");
    expect(errorSpy).toHaveBeenCalledOnce();
  });

  it("replaces an unknown DB message with the fallback", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(actionFailure("updateProfile", { message: 'column "x" does not exist', code: "42703" }, "Gagal menyimpan profil"))
      .toEqual({ ok: false, error: "Gagal menyimpan profil" });
  });

  it("passes RPC payment guards through and logs the detail", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(actionFailure("payDebt", { message: "Nominal pembayaran melebihi sisa hutang/tagihan", code: "P0001" }, "Gagal memproses pembayaran"))
      .toEqual({ ok: false, error: "Nominal pembayaran melebihi sisa hutang/tagihan" });
    expect(errorSpy).toHaveBeenCalledWith("[action:payDebt]", {
      code: "P0001",
      message: "Nominal pembayaran melebihi sisa hutang/tagihan",
    });
  });

  it("falls back when the error is null", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(actionFailure("x", null, "Gagal menyimpan profil")).toEqual({
      ok: false,
      error: "Gagal menyimpan profil",
    });
  });

  it("falls back when the error message is empty", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(actionFailure("x", { message: "   ", code: null }, "Gagal menyimpan profil")).toEqual({
      ok: false,
      error: "Gagal menyimpan profil",
    });
  });
});
