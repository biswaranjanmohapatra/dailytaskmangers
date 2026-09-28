import { useState, useEffect } from "react";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export function NoteModal({
  isOpen,
  onClose,
  trackKey,
  itemId,
  itemName,
  itemCategory,
}: {
  isOpen: boolean;
  onClose: () => void;
  trackKey: string;
  itemId: string;
  itemName: string;
  itemCategory?: string;
}) {
  const { record, patchItem } = useStore();
  const rec = record(trackKey, itemId);

  const [notes, setNotes] = useState("");
  const [approach, setApproach] = useState("");
  const [timeComplexity, setTimeComplexity] = useState("");
  const [spaceComplexity, setSpaceComplexity] = useState("");
  const [minutes, setMinutes] = useState("");
  const [savedMessage, setSavedMessage] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setNotes(rec?.notes || "");
      setApproach(rec?.approach || "");
      setTimeComplexity(rec?.timeComplexity || "");
      setSpaceComplexity(rec?.spaceComplexity || "");
      setMinutes(rec?.minutes ? String(rec.minutes) : "");
      setSavedMessage(false);
    }
  }, [isOpen, rec]);

  if (!isOpen) return null;

  const handleSave = () => {
    patchItem(trackKey, itemId, {
      notes,
      approach,
      timeComplexity,
      spaceComplexity,
      minutes: Number(minutes) || 0,
    });
    setSavedMessage(true);
    setTimeout(() => setSavedMessage(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="relative w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900 text-gray-900 dark:text-zinc-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-gray-100 pb-3 dark:border-zinc-800">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              <span>📝 Topic Notes & Revision</span>
              {itemCategory && <span className="text-gray-400">· {itemCategory}</span>}
            </div>
            <h3 className="mt-1 text-base font-bold leading-snug">{itemName}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="mt-4 space-y-3.5 max-h-[70vh] overflow-y-auto pr-1">
          {/* Notes & Key Points */}
          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-zinc-300 mb-1">
              What I Learned / Key Takeaways & Mistakes
            </label>
            <textarea
              rows={3}
              placeholder="Record core concepts, syntax, edge cases, or mistakes to avoid..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-xs outline-none focus:border-blue-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800/80 dark:focus:bg-zinc-800"
            />
          </div>

          {/* Approach & Logic */}
          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-zinc-300 mb-1">
              Approach / Solution Outline
            </label>
            <input
              type="text"
              placeholder="e.g. Kadane's algorithm / Two Pointers / Hash Map"
              value={approach}
              onChange={(e) => setApproach(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2 text-xs outline-none focus:border-blue-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800/80 dark:focus:bg-zinc-800"
            />
          </div>

          {/* Grid: Time Complexity, Space Complexity, Time Spent */}
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-400 mb-1">
                Time Complexity
              </label>
              <input
                type="text"
                placeholder="e.g. O(N)"
                value={timeComplexity}
                onChange={(e) => setTimeComplexity(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs outline-none focus:border-blue-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800/80"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-400 mb-1">
                Space Complexity
              </label>
              <input
                type="text"
                placeholder="e.g. O(1)"
                value={spaceComplexity}
                onChange={(e) => setSpaceComplexity(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs outline-none focus:border-blue-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800/80"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-600 dark:text-zinc-400 mb-1">
                Time Logged (min)
              </label>
              <input
                type="number"
                placeholder="e.g. 25"
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs outline-none focus:border-blue-500 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800/80"
              />
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-3 dark:border-zinc-800">
          <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            {savedMessage ? "✓ Notes saved to LocalStorage" : ""}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-gray-200 px-4 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                handleSave();
                onClose();
              }}
              className="rounded-xl bg-blue-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-blue-700 shadow-sm transition-colors"
            >
              Save Notes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
