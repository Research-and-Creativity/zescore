import React, { useEffect, useState } from "react";
import { useKioskStore, type Category } from "@/store/useKioskStore";
import api from "@/config/api";
import { toast } from "@/utils/toast";

const KioskCategorySelect: React.FC = () => {
  const {
    evaluator,
    selectedTeam,
    remaining,
    setRemaining,
    setSelectedCategory,
    setStep,
    backToTeamSelect,
    resetKiosk,
    votesRemaining,
    setVotesRemaining,
  } = useKioskStore();

  const [checking, setChecking] = useState(true);
  const [confirmCat, setConfirmCat] = useState<Category | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isStudent = evaluator?.type === "STUDENT";

  useEffect(() => {
    if (!evaluator || !selectedTeam) return;
    // Status loading & error direset saat dependency berubah.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setChecking(true);
    setError(null);
    api
      .post("/kiosk/check-remaining", {
        idNumber: evaluator.idNumber,
        teamId: selectedTeam.teamId,
      })
      .then((res) => {
        const rem: Category[] = res.data?.data?.remaining ?? [];
        setRemaining(rem);
        if (isStudent) {
          // Server adalah sumber kebenaran: tiap kategori = 1 voucher.
          const serverVotes = res.data?.data?.votesRemaining;
          setVotesRemaining(
            typeof serverVotes === "number" ? serverVotes : rem.length,
          );
        }
      })
      .catch((err) => {
        const msg = err?.response?.data?.message;
        setError(msg ?? "Gagal memeriksa status kategori.");
      })
      .finally(() => setChecking(false));
  }, [evaluator, selectedTeam, isStudent, setRemaining, setVotesRemaining]);

  if (!evaluator || !selectedTeam) return null;

  const handleSelect = (cat: Category) => {
    if (!remaining.includes(cat)) return;
    if (isStudent && votesRemaining <= 0) {
      // Sudah menggunakan semua voucher, tampilkan pesan dan jangan lanjut
      setError("Voucher Anda habis! Anda sudah memberikan 2 vote.");
      return;
    }
    if (isStudent) {
      setConfirmCat(cat);
    } else {
      setSelectedCategory(cat);
      setStep("SCORE_DOSEN");
    }
  };

  const handleConfirmVote = async () => {
    if (!confirmCat) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.post("/kiosk/vote-student", {
        idNumber: evaluator.idNumber,
        teamId: selectedTeam.teamId,
        category: confirmCat,
      });

      // Tampilkan toast notifikasi
      if (isStudent) {
        // Prioritas: sisa voucher dari server (akurat lintas sesi/device).
        // Fallback: hitung dari kategori yang tersisa di state.
        const serverVotes = res.data?.data?.votesRemaining;
        const sisa =
          typeof serverVotes === "number"
            ? serverVotes
            : remaining.filter((c) => c !== confirmCat).length;

        setVotesRemaining(sisa);
        toast({
          message:
            sisa > 0
              ? `Vote berhasil untuk tim ${selectedTeam.teamName}! Sisa ${sisa} vote lagi.`
              : `Vote berhasil untuk tim ${selectedTeam.teamName}! Kedua voucher sudah terpakai. Terima kasih!`,
          type: "success",
        });

        setConfirmCat(null);
        if (sisa > 0) {
          // Masih ada voucher: kembali ke daftar tim tanpa login ulang.
          backToTeamSelect();
        } else {
          // Voucher habis: kembali ke layar login kiosk.
          resetKiosk();
        }
        return;
      }

      toast({
        message: `Penilaian untuk tim ${selectedTeam.teamName} berhasil disimpan!`,
        type: "success",
      });
      setConfirmCat(null);
      backToTeamSelect();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })
        .response?.data?.message;
      setError(msg ?? "Gagal mengirim vote.");
      toast({
        message: `Gagal vote: ${msg ?? "Error"}`,
        type: "error",
      });
      setConfirmCat(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-xl bg-white border border-[#d6d6d0] rounded-sm p-8">
      <div className="flex items-start justify-between gap-4 mb-6 pb-4 border-b border-[#e2e2dd]">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-blue-600 mb-1">
            Langkah 03 / Pilih Kategori
          </p>
          <h1 className="text-xl font-semibold text-[#111111]">
            {selectedTeam.teamName}{" "}
            <span className="text-xs font-mono bg-[#111111] text-white px-2 py-0.5 rounded-sm ml-1">
              {selectedTeam.boothNumber}
            </span>
          </h1>
        </div>
        <button
          onClick={backToTeamSelect}
          className="text-xs font-medium text-[#555550] hover:text-[#111111] border border-[#d6d6d0] px-3 py-1.5 rounded-sm"
        >
          &lt;- Ganti Tim
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 border border-red-300 bg-red-50 text-red-800 text-xs rounded-sm">
          {error}
        </div>
      )}

      {checking ? (
        <div className="py-10 text-center text-sm text-[#666660]">
          Memeriksa kategori yang tersedia...
        </div>
      ) : votesRemaining <= 0 ? (
        // Tampilkan pesan voucher habis
        <div className="py-8 text-center">
          <p className="text-sm text-[#555550] mb-4">
            <strong>Anda sudah memberikan 2 vote.</strong>
          </p>
          <p className="text-slate-600 mb-4">
            Terima kasih telah berpartisipasi di kiosk penilaian.
          </p>
          <button
            onClick={resetKiosk}
            className="px-4 py-2 bg-[#060b19] hover:bg-blue-600 text-white text-sm font-medium rounded-sm transition-colors"
          >
            Keluar Kiosk
          </button>
        </div>
      ) : remaining.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-sm text-[#555550] mb-4">
            Anda sudah {isStudent ? "memberikan vote" : "memberikan nilai"}
            untuk semua kategori pada tim ini.
          </p>
          {isStudent && (
            <p className="text-slate-600 mb-4">
              Sisa voucher: {votesRemaining} dari 2
            </p>
          )}
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={backToTeamSelect}
              className="px-4 py-2 bg-[#060b19] hover:bg-blue-600 text-white text-sm font-medium rounded-sm transition-colors"
            >
              Pilih Tim Lain
            </button>
            {!isStudent && (
              <button
                onClick={resetKiosk}
                className="px-4 py-2 border border-[#d6d6d0] text-sm font-medium rounded-sm hover:bg-[#efefec]"
              >
                Selesai / Ganti Identitas
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(["POSTER", "PRODUCT"] as Category[]).map((cat) => {
            const available = remaining.includes(cat);
            return (
              <button
                key={cat}
                disabled={!available}
                onClick={() => handleSelect(cat)}
                className={`text-left p-5 rounded-sm border transition-colors ${
                  available
                    ? "bg-white border-[#d6d6d0] hover:border-[#111111]"
                    : "bg-[#efefec] border-[#e2e2dd] text-[#888880] cursor-not-allowed"
                }`}
              >
                <p className="text-xs font-mono uppercase tracking-wider text-[#666660] mb-1">
                  Kategori
                </p>
                <p className="text-lg font-semibold text-[#111111] mb-1">
                  {cat === "POSTER" ? "Poster" : "Product"}
                </p>
                <p className="text-xs text-[#555550]">
                  {available
                    ? isStudent
                      ? "Klik untuk vote"
                      : "Klik untuk input nilai (0–100)"
                    : "Sudah dinilai"}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {/* Confirm Dialog */}
      {confirmCat && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#111111] rounded-sm p-6 w-full max-w-sm">
            <p className="text-xs font-mono uppercase tracking-widest text-[#666660] mb-1">
              Konfirmasi Vote
            </p>
            <h3 className="text-lg font-semibold text-[#111111] mb-2">
              {selectedTeam.teamName} - {confirmCat}
            </h3>
            <p className="text-sm text-[#555550] mb-5">
              Vote tidak dapat dibatalkan setelah dikirim. Lanjutkan?
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmCat(null)}
                disabled={submitting}
                className="flex-1 py-2 border border-[#d6d6d0] text-sm font-medium rounded-sm hover:bg-[#efefec]"
              >
                Batal
              </button>
              <button
                onClick={handleConfirmVote}
                disabled={submitting}
                className="flex-1 py-2 bg-[#111111] text-white text-sm font-medium rounded-sm hover:bg-[#222220] disabled:opacity-50"
              >
                {submitting ? "Mengirim..." : "Konfirmasi"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default KioskCategorySelect;