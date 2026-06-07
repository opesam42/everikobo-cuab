"use client";

import { useState, useRef, useCallback } from "react";
import Image from "next/image";
import { Camera, Upload, X, CheckCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ExtractedTransaction } from "@/types";

interface UploadZoneProps {
  onTransactionsExtracted: (
    transactions: ExtractedTransaction[],
    scanId: string | null,
    notes: string
  ) => void;
}

type UploadState = "idle" | "dragging" | "uploading" | "success" | "error";

export function UploadZone({ onTransactionsExtracted }: UploadZoneProps) {
  const [state, setState] = useState<UploadState>("idle");
  const [preview, setPreview] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(
    async (file: File) => {
      if (!file.type.startsWith("image/")) {
        setErrorMsg("Please upload an image file (JPEG, PNG, WebP)");
        setState("error");
        return;
      }

      // Show preview
      const url = URL.createObjectURL(file);
      setPreview(url);
      setState("uploading");
      setErrorMsg(null);

      try {
        const formData = new FormData();
        formData.append("image", file);

        const res = await fetch("/api/scan", {
          method: "POST",
          body: formData,
        });

        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error ?? "Scan failed");
        }

        setConfidence(data.confidence);
        setState("success");
        onTransactionsExtracted(data.transactions, data.scan_id, data.notes ?? "");
      } catch (err) {
        setErrorMsg((err as Error).message);
        setState("error");
      }
    },
    [onTransactionsExtracted]
  );

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setState("idle");
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = "";
  }

  function reset() {
    setState("idle");
    setPreview(null);
    setErrorMsg(null);
    setConfidence(null);
    if (preview) URL.revokeObjectURL(preview);
  }

  return (
    <div className="space-y-4">
      {/* Drop zone */}
      <div
        onDrop={handleDrop}
        onDragOver={(e) => { e.preventDefault(); setState("dragging"); }}
        onDragLeave={() => setState((s) => (s === "dragging" ? "idle" : s))}
        onClick={() => state === "idle" && fileInputRef.current?.click()}
        className={cn(
          "relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed",
          "min-h-[220px] cursor-pointer transition-colors",
          state === "idle" && "border-gray-300 bg-gray-50 hover:border-brand-400 hover:bg-brand-50",
          state === "dragging" && "border-brand-500 bg-brand-50",
          state === "uploading" && "border-gray-200 bg-gray-50 cursor-not-allowed",
          state === "success" && "border-success-400 bg-success-50 cursor-default",
          state === "error" && "border-danger-400 bg-danger-50 cursor-default"
        )}
      >
        {preview && (
          <div className="absolute inset-0 rounded-2xl overflow-hidden">
            <Image
              src={preview}
              alt="Notebook preview"
              fill
              className="object-contain opacity-20"
            />
          </div>
        )}

        <div className="relative z-10 flex flex-col items-center gap-3 text-center px-6">
          {state === "idle" || state === "dragging" ? (
            <>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-100">
                <Camera className="h-6 w-6 text-brand-700" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-700">
                  Drop your notebook photo here
                </p>
                <p className="mt-0.5 text-xs text-gray-400">
                  or click to select — JPEG, PNG, WebP up to 10 MB
                </p>
              </div>
            </>
          ) : state === "uploading" ? (
            <>
              <div className="h-10 w-10 rounded-full border-2 border-brand-600 border-t-transparent animate-spin" />
              <p className="text-sm font-medium text-gray-700">
                AI is reading your notebook...
              </p>
              <p className="text-xs text-gray-400">This takes 5–10 seconds</p>
            </>
          ) : state === "success" ? (
            <>
              <CheckCircle className="h-10 w-10 text-success-600" />
              <p className="text-sm font-semibold text-success-700">
                Scan complete
              </p>
              {confidence != null && (
                <p className="text-xs text-gray-500">
                  AI confidence: {Math.round(confidence * 100)}%
                </p>
              )}
            </>
          ) : (
            <>
              <AlertCircle className="h-10 w-10 text-danger-500" />
              <p className="text-sm font-semibold text-danger-700">
                Scan failed
              </p>
              <p className="text-xs text-danger-600">{errorMsg}</p>
            </>
          )}
        </div>
      </div>

      {/* Action row */}
      <div className="flex gap-2">
        {(state === "success" || state === "error") && (
          <Button variant="outline" onClick={reset} size="sm">
            <X className="h-3.5 w-3.5" />
            Scan another
          </Button>
        )}
        {state === "idle" && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-3.5 w-3.5" />
            Choose file
          </Button>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  );
}
