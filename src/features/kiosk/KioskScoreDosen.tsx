import React, { useState } from "react";
import { useKioskStore } from "@/store/useKioskStore";
import api from "@/config/api";
import { toast } from "@/utils/toast";

const KioskScoreDosen: React.FC = () => {
  const {
    evaluator,
    selectedTeam,
    selectedCategory,
    remaining,
    setStep,
    setRemaining,
    backToTeamSelect,
  } = useKioskStore();

  const [rawInput, setRawInput] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);

  if (!evaluator || !selectedTeam || !selectedCategory) return null;

  const numScore = rawInput === "" ? NaN : Number(rawInput);
  const isInteger = rawInput !== "" && /^\d+$/.test(rawInput);
  const inRange = !isNaN(numScore) && numScore >= 0 && numScore <= 100;
  const isValid = isInteger && inRange;

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (/^\d{0,3}$/.test(val)) {
      setRawInput(val);
      setError(null);
    }
  };

  const handleSubmit = async () => {
    if (!isValid) return;
    setLoading(true);
    setError(null);
    try {
      await api.post("/kiosk/score-lecturer", {
        evaluatorId: evaluator.idNumber,
        teamId: selectedTeam.teamId,
        category: selectedCategory,
        score: numScore,
      });
      const nextRemaining = remaining.filter((c) => c !== selectedCategory);
      setRemaining(nextRemaining);
      toast({
        message: `Nilai ${selectedCategory} untuk ${selectedTeam.teamName} berhasil disimpan (${numScore}).`,
        type: "success",
      });
      setConfirm(false);
      setStep("SUCCESS");
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })
        .response?.data?.message;
      setError(msg ?? "Gagal menyimpan nilai.");
      toast({
        message: `Gagal menyimpan nilai: ${msg ?? "Error"}`,
        type: "error",
      });
      setConfirm(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-white border border-[#d6d6d0] rounded-sm p-8">
      <div className="flex items-start justify-between gap-4 mb-6 pb-4 border-b border-[#e2e2dd]">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-blue-600 mb-1">
            Langkah 04 / Input Nilai Dosen
          </p>
          <h1 className="text-xl font-semibold text-[#111111]">
            {selectedTeam.teamName} - {selectedCategory}
          </h1>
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

      <div className="mb-6">
        <label className="block text-xs font-medium text-[#333330] mb-1.5">
          Nilai (0 – 100)
        </label>
        <input
          type="text"
          inputMode="numeric"
          autoFocus
          value={rawInput}
          onChange={handleInput}
          placeholder="0 - 100"
          className="w-full border border-[#d6d6d0] bg-white px-4 py-3 text-3xl font-mono font-semibold text-center rounded-sm focus:outline-none focus:border-[#111111]"
        />
        {rawInput !== "" && !isValid && (
          <p className="text-xs text-red-700 mt-1.5">
            Masukkan angka bulat antara 0 sampai 100.
          </p>
        )}
      </div>

      <button
        onClick={() => setConfirm(true)}
        disabled={!isValid || loading}
        className="w-full bg-[#060b19] hover:bg-blue-600 text-white text-sm font-medium py-2.5 px-4 rounded-sm transition-colors disabled:opacity-40"
      >
        Simpan Nilai
      </button>

      {confirm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#111111] rounded-sm p-6 w-full max-w-sm">
            <p className="text-xs font-mono uppercase tracking-widest text-[#666660] mb-1">
              Konfirmasi Nilai
            </p>
            <h3 className="text-lg font-semibold text-[#111111] mb-2">
              {selectedTeam.teamName} ({selectedCategory})
            </h3>
            <p className="text-sm text-[#555550] mb-5">
              Anda akan menyimpan nilai{" "}
              <span className="font-mono font-bold text-[#111111]">
                {numScore}
              </span>
              . Lanjutkan?
            </p>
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
