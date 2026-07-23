import { useCallback, useState } from "react";
import type { RequestLogEntry, TokenUsage } from "@/types";

export function useRequestLog() {
  const [logs, setLogs] = useState<RequestLogEntry[]>([]);
  const [lastUsage, setLastUsage] = useState<TokenUsage | null>(null);

  const pushLog = useCallback((entry: RequestLogEntry) => {
    setLogs((prev) => [entry, ...prev].slice(0, 50));
    if (entry.usage) setLastUsage(entry.usage);
  }, []);

  const clearLogs = useCallback(() => {
    setLogs([]);
    setLastUsage(null);
  }, []);

  return { logs, lastUsage, pushLog, clearLogs };
}
