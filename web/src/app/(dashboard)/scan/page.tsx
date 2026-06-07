"use client";

import { useState } from "react";
import { Camera, Info } from "lucide-react";
import { Card } from "@/components/ui/card";
import { UploadZone } from "@/components/scan/upload-zone";
import { AddTransactionModal } from "@/components/transactions/add-transaction-modal";
import type { ExtractedTransaction, Transaction } from "@/types";

export default function ScanPage() {
  const [extracted, setExtracted] = useState<ExtractedTransaction[]>([]);
  const [scanId, setScanId] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [savedCount, setSavedCount] = useState(0);

  function handleExtracted(
    transactions: ExtractedTransaction[],
    id: string | null,
    scanNotes: string
  ) {
    setExtracted(transactions);
    setScanId(id);
    setNotes(scanNotes);
    if (transactions.length > 0) {
      setModalOpen(true);
    }
  }

  function handleSaved(transactions: Transaction[]) {
    setSavedCount((c) => c + transactions.length);
    setExtracted([]);
    setScanId(null);
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="page-container max-w-2xl space-y-6">
        {savedCount > 0 && (
          <div className="rounded-xl bg-success-50 border border-success-200 px-4 py-3 text-sm text-success-700 flex items-center gap-2">
            <span className="font-semibold">{savedCount} records saved</span> successfully this session.
          </div>
        )}

        <Card>
          <div className="flex items-start gap-3 mb-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-100 shrink-0">
              <Camera className="h-4.5 w-4.5 text-brand-700" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-gray-900">
                Upload a notebook page
              </h2>
              <p className="text-sm text-gray-500 mt-0.5">
                AI will read the handwriting and extract your records
              </p>
            </div>
          </div>

          <UploadZone onTransactionsExtracted={handleExtracted} />
        </Card>

        {/* Tips */}
        <Card>
          <div className="flex items-start gap-2 mb-3">
            <Info className="h-4 w-4 text-brand-600 shrink-0 mt-0.5" />
            <h3 className="text-sm font-semibold text-gray-900">
              Tips for better scans
            </h3>
          </div>
          <ul className="space-y-2 text-sm text-gray-500">
            {[
              "Use good lighting — avoid shadows across the page",
              "Keep the notebook flat so the text doesn't warp",
              "Include the date column in every shot",
              "Each page = one scan — don't try to fit multiple pages",
              "If a page is blurry, retake it before scanning",
            ].map((tip) => (
              <li key={tip} className="flex gap-2">
                <span className="text-brand-400 shrink-0">·</span>
                {tip}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Confirm modal */}
      <AddTransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={handleSaved}
        prefill={extracted}
        scanId={scanId}
      />
    </div>
  );
}
