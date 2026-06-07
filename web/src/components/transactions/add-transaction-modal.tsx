"use client";

import { useState, useEffect } from "react";
import { Modal } from "@/components/ui/modal";
import { Input, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { Transaction, ExtractedTransaction } from "@/types";

interface AddTransactionModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: (transactions: Transaction[]) => void;
  prefill?: ExtractedTransaction[];  // pre-populated from scan
  scanId?: string | null;
}

type FormRow = {
  date: string;
  type: "income" | "expense";
  category: string;
  description: string;
  amount: string;
};

const EMPTY_ROW: FormRow = {
  date: new Date().toISOString().split("T")[0],
  type: "income",
  category: "sales",
  description: "",
  amount: "",
};

export function AddTransactionModal({
  open,
  onClose,
  onSaved,
  prefill,
  scanId,
}: AddTransactionModalProps) {
  const initial: FormRow[] = prefill?.length
    ? prefill.map((t) => ({
        date: t.date,
        type: t.type,
        category: t.category,
        description: t.description,
        amount: String(t.amount),
      }))
    : [{ ...EMPTY_ROW }];

  const [rows, setRows] = useState<FormRow[]>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setRows(
        prefill?.length
          ? prefill.map((t) => ({
              date: t.date,
              type: t.type,
              category: t.category,
              description: t.description,
              amount: String(t.amount),
            }))
          : [{ ...EMPTY_ROW }]
      );
      setError(null);
    }
  }, [open, prefill]);

  function updateRow(index: number, field: keyof FormRow, value: string) {
    setRows((prev) =>
      prev.map((r, i) => (i === index ? { ...r, [field]: value } : r))
    );
  }

  function addRow() {
    setRows((prev) => [...prev, { ...EMPTY_ROW }]);
  }

  function removeRow(index: number) {
    setRows((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSave() {
    const valid = rows.filter((r) => r.amount && Number(r.amount) > 0);
    if (!valid.length) {
      setError("Please fill in at least one transaction with a valid amount");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const payload = valid.map((r) => ({
        date: r.date,
        type: r.type,
        category: r.category,
        description: r.description || null,
        amount: Number(r.amount),
        source: scanId ? "scan" : "manual",
        scan_id: scanId ?? null,
      }));

      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Save failed");

      onSaved(data.transactions);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={prefill?.length ? "Confirm Extracted Records" : "Add Transaction"}
      description={
        prefill?.length
          ? `${prefill.length} record${prefill.length !== 1 ? "s" : ""} found — review before saving`
          : "Manually enter a business transaction"
      }
      size="lg"
    >
      <div className="px-6 pb-6 space-y-4">
        {rows.map((row, i) => (
          <div
            key={i}
            className="rounded-xl border border-gray-100 p-4 space-y-3 relative"
          >
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Date"
                type="date"
                value={row.date}
                onChange={(e) => updateRow(i, "date", e.target.value)}
              />
              <Select
                label="Type"
                value={row.type}
                onChange={(e) => updateRow(i, "type", e.target.value as "income" | "expense")}
              >
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Amount (₦)"
                type="number"
                placeholder="e.g. 5000"
                value={row.amount}
                onChange={(e) => updateRow(i, "amount", e.target.value)}
                min={1}
              />
              <Select
                label="Category"
                value={row.category}
                onChange={(e) => updateRow(i, "category", e.target.value)}
              >
                <option value="sales">Sales</option>
                <option value="inventory">Inventory</option>
                <option value="transport">Transport</option>
                <option value="rent">Rent</option>
                <option value="utilities">Utilities</option>
                <option value="wages">Wages</option>
                <option value="other">Other</option>
              </Select>
            </div>

            <Input
              label="Description (optional)"
              placeholder="e.g. Sold 5 bags of rice"
              value={row.description}
              onChange={(e) => updateRow(i, "description", e.target.value)}
            />

            {rows.length > 1 && (
              <button
                onClick={() => removeRow(i)}
                className="absolute top-3 right-3 text-xs text-gray-400 hover:text-danger-600"
              >
                Remove
              </button>
            )}
          </div>
        ))}

        <button
          onClick={addRow}
          className="text-xs text-brand-600 hover:text-brand-700 font-medium"
        >
          + Add another row
        </button>

        {error && (
          <p className="text-xs text-danger-600 bg-danger-50 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSave} loading={saving}>
            Save {rows.filter((r) => r.amount).length} record
            {rows.filter((r) => r.amount).length !== 1 ? "s" : ""}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
