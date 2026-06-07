import type {
  ScoreRequest,
  ScoreResponse,
  FraudCheckRequest,
  FraudCheckResponse,
} from "@/types";

const ML_URL = process.env.ML_SERVICE_URL ?? "http://localhost:8000";
const ML_KEY = process.env.ML_API_KEY ?? "";

async function mlFetch<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${ML_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": ML_KEY,
    },
    body: JSON.stringify(body),
    // 30s timeout — Railway cold starts can take 20s+
    signal: AbortSignal.timeout(30_000),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`ML service error ${res.status}: ${text}`);
  }

  return res.json() as Promise<T>;
}

export async function computeScore(
  req: ScoreRequest
): Promise<ScoreResponse> {
  return mlFetch<ScoreResponse>("/score", req);
}

export async function checkFraud(
  req: FraudCheckRequest
): Promise<FraudCheckResponse> {
  return mlFetch<FraudCheckResponse>("/fraud-check", req);
}

export interface BaselineEntry {
  category: string;
  mean: number;
  variance: number;
  count: number;
}

export async function dumpBaselines(): Promise<BaselineEntry[]> {
  const res = await fetch(`${ML_URL}/baselines`, {
    headers: { "X-API-Key": ML_KEY },
    signal: AbortSignal.timeout(5_000),
  });
  if (!res.ok) throw new Error(`Failed to dump baselines: ${res.status}`);
  const data = await res.json();
  return data.baselines as BaselineEntry[];
}

export async function restoreBaselines(baselines: BaselineEntry[]): Promise<void> {
  const res = await fetch(`${ML_URL}/baselines/restore`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-API-Key": ML_KEY },
    body: JSON.stringify(baselines),
    signal: AbortSignal.timeout(5_000),
  });
  if (!res.ok) throw new Error(`Failed to restore baselines: ${res.status}`);
}

export async function mlHealthCheck(): Promise<boolean> {
  try {
    const res = await fetch(`${ML_URL}/health`, {
      signal: AbortSignal.timeout(3_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
