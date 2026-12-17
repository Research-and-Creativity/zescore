import React, { useEffect, useState } from "react";
import { useKioskStore, type Category } from "@/store/useKioskStore";
import api from "@/config/api";
import { toast } from "@/utils/toast";

type ScoreMap = Record<Category, string>;

const CATEGORIES: Category[] = ["POSTER", "PRODUCT"];
const LABEL: Record<Category, string> = { POSTER: "Poster", PRODUCT: "Product" };

const isValidScore = (value: string): boolean =>
  value !== "" && /^\d+$/.test(value) && Number(value) >= 0 && Number(value) <= 100;

const KioskScoreDosen: React.FC = () => {
  const { evaluator, selectedTeam, backToTeamSelect } = useKioskStore();

  const [remaining, setRemaining] = useState<Category[]>([]);
  const [checking, setChecking] = useState(true);
  const [scores, setScores] = useState<ScoreMap>({ POSTER: "", PRODUCT: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    if (!evaluator || !selectedTeam) return;
    let cancelled = false;
    // Komponen di-mount ulang tiap kali step SCORE_DOSEN dibuka, sehingga
    // state checking/error sudah segar tanpa perlu setState di dalam effect.
    api
      .post("/kiosk/check-remaining", {
        idNumber: evaluator.idNumber,
        teamId: selectedTeam.teamId,
      })
      .then((res) => {
        if (cancelled) return;
        const rem: Category[] = res.data?.data?.remaining ?? [];
        setRemaining(rem);
      })
      .catch((err) => {
        if (cancelled) return;
        const msg = err?.response?.data?.message;
        setError(msg ?? "Gagal memeriksa status kategori.");
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [evaluator, selectedTeam]);

  if (!evaluator || !selectedTeam) return null;

  const handleInput = (cat: Category, value: string) => {
    if (/^\d{0,3}$/.test(value)) {
      setScores((prev) => ({ ...prev, [cat]: value }));
      setError(null);
    }
  };

  const toSubmit = CATEGORIES.filter(
    (cat) => remaining.includes(cat) && isValidScore(scores[cat]),
  );
  const hasInvalidFilled = CATEGORIES.some(
    (cat) => remaining.includes(cat) && scores[cat] !== "" && !isValidScore(scores[cat]),
  );
  const canSubmit = !checking && !loading && toSubmit.length > 0 && !hasInvalidFilled;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setLoading(true);
    setError(null);
    try {
      for (const cat of toSubmit) {
        await api.post("/kiosk/score-lecturer", {
          evaluatorId: evaluator.idNumber,
          teamId: selectedTeam.teamId,
          category: cat,
          score: Number(scores[cat]),
        });
      }
      const summary = toSubmit
        .map((cat) => `${LABEL[cat]} ${scores[cat]}`)
        .join(", ");
      toast({
        message: `Nilai ${selectedTeam.teamName} tersimpan (${summary}).`,
        type: "success",
      });
      setConfirm(false);
      backToTeamSelect();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } }).response?.data?.message;
      setError(msg ?? "Gagal menyimpan nilai.");
      toast({ message: `Gagal menyimpan nilai: ${msg ?? "Error"}`, type: "error" });
      setConfirm(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-xl bg-white border border-[#d6d6d0] rounded-sm p-8">
      <div className="flex items-start justify-between gap-4 mb-6 pb-4 border-b border-[#e2e2dd]">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-blue-600 mb-1">
            Langkah 03 / Penilaian Dosen
          </p>
          <h1 className="text-xl font-semibold text-[#111111]">
            {selectedTeam.teamName}{" "}
            <span className="text-xs font-mono bg-[#111111] text-white px-2 py-0.5 rounded-sm ml-1">
              {selectedTeam.boothNumber}
            </span>
          </h1>
          <p className="text-xs text-[#555550] mt-1">
            Isi nilai Poster dan/atau Product (0–100), lalu simpan.
          </p>
        </div>
        <button
          onClick={backToTeamSelect}
          className="text-xs font-medium text-[#555550] hover:text-[#111111] border border-[#d6d6d0] px-3 py-1.5 rounded-sm"
        >
          ← Tim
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
      ) : remaining.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-sm text-[#555550] mb-4">
            Anda sudah menilai semua kategori untuk tim ini.
          </p>
          <button
            onClick={backToTeamSelect}
            className="px-4 py-2 bg-[#060b19] hover:bg-blue-600 text-white text-sm font-medium rounded-sm transition-colors"
          >
            Kembali ke Daftar Tim
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            {CATEGORIES.map((cat) => {
              const available = remaining.includes(cat);
              const value = scores[cat];
              const invalid = value !== "" && !isValidScore(value);
              return (
                <div
                  key={cat}
                  className={`p-4 border rounded-sm ${
                    available ? "border-[#d6d6d0] bg-white" : "border-[#e2e2dd] bg-[#efefec]"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-medium text-[#333330]">
                      Nilai {LABEL[cat]}
                    </label>
                    {!available && (
                      <span className="text-[10px] font-mono uppercase tracking-wider text-[#888880]">
                        Sudah dinilai
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    disabled={!available}
                    value={available ? value : ""}
                    onChange={(e) => handleInput(cat, e.target.value)}
                    placeholder={available ? "0 - 100" : "-"}
                    className="w-full border border-[#d6d6d0] bg-white px-3 py-2.5 text-2xl font-mono font-semibold text-center rounded-sm focus:outline-none focus:border-[#111111] disabled:bg-[#efefec] disabled:text-[#888880]"
                  />
                  {invalid && (
                    <p className="text-xs text-red-700 mt-1.5">
                      Angka bulat 0–100.
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <button
            onClick={() => setConfirm(true)}
            disabled={!canSubmit}
            className="w-full bg-[#060b19] hover:bg-blue-600 text-white text-sm font-medium py-2.5 px-4 rounded-sm transition-colors disabled:opacity-40"
          >
            Simpan Nilai
          </button>
        </>
      )}

      {confirm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#111111] rounded-sm p-6 w-full max-w-sm">
            <p className="text-xs font-mono uppercase tracking-widest text-[#666660] mb-1">
              Konfirmasi Nilai
            </p>
            <h3 className="text-lg font-semibold text-[#111111] mb-2">
              {selectedTeam.teamName}
            </h3>
            <div className="text-sm text-[#555550] mb-5 space-y-1">
              {toSubmit.map((cat) => (
                <p key={cat}>
                  {LABEL[cat]}:{" "}
                  <span className="font-mono font-bold text-[#111111]">
                    {scores[cat]}
                  </span>
                </p>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirm(false)}
                disabled={loading}
                className="flex-1 py-2 border border-[#d6d6d0] text-sm font-medium rounded-sm hover:bg-[#efefec]"
              >
                Batal
              </button>
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex-1 py-2 bg-[#060b19] hover:bg-blue-600 text-white text-sm font-medium rounded-sm transition-colors disabled:opacity-50"
              >
                {loading ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default KioskScoreDosen;
