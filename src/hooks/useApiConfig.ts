import { useCallback, useEffect, useState } from "react";
import { clearStoredConfig, loadConfig, saveConfig } from "@/lib/storage";
import { DEFAULT_CONFIG, type ApiConfig } from "@/types";

export function useApiConfig() {
  const [config, setConfig] = useState<ApiConfig>(() => loadConfig());
  const [savedHint, setSavedHint] = useState("");

  useEffect(() => {
    // sync key to session on load if not remembered
    if (!config.rememberKey && config.apiKey) {
      sessionStorage.setItem("ai-chat-tester:apiKey", config.apiKey);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const updateConfig = useCallback((patch: Partial<ApiConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const persist = useCallback(() => {
    saveConfig(config);
    setSavedHint("配置已保存");
    window.setTimeout(() => setSavedHint(""), 2000);
  }, [config]);

  const reset = useCallback(() => {
    clearStoredConfig();
    setConfig({ ...DEFAULT_CONFIG });
    setSavedHint("已清空配置");
    window.setTimeout(() => setSavedHint(""), 2000);
  }, []);

  return { config, setConfig, updateConfig, persist, reset, savedHint };
}
