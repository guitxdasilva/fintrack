"use client";

import { useCallback, useEffect, useReducer, useState, useSyncExternalStore } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";

export interface PushDevice {
  id: string;
  endpoint: string;
  label: string | null;
  createdAt: string;
  notifyBudget: boolean;
  notifyWeekly: boolean;
  notifyWhatsapp: boolean;
  /** WhatsApp number of whoever uses the device */
  whatsappPhoneId: string | null;
}

export type DevicePreferences = Partial<
  Pick<PushDevice, "notifyBudget" | "notifyWeekly" | "notifyWhatsapp" | "whatsappPhoneId">
>;

const QUERY_KEY = ["push"] as const;

/** VAPID keys are base64url; the Push API wants bytes. */
function keyToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

/** "Android · Chrome", to tell devices apart in the list. */
export function deviceLabel(userAgent: string): string {
  const os = /Android/i.test(userAgent)
    ? "Android"
    : /iPhone|iPad/i.test(userAgent)
      ? "iPhone"
      : /Windows/i.test(userAgent)
        ? "Windows"
        : /Mac OS/i.test(userAgent)
          ? "Mac"
          : /Linux/i.test(userAgent)
            ? "Linux"
            : "Navegador";
  const browser = /SamsungBrowser/i.test(userAgent)
    ? "Samsung Internet"
    : /Edg\//i.test(userAgent)
      ? "Edge"
      : /Firefox/i.test(userAgent)
        ? "Firefox"
        : /Chrome/i.test(userAgent)
          ? "Chrome"
          : /Safari/i.test(userAgent)
            ? "Safari"
            : null;
  return browser ? `${os} · ${browser}` : os;
}

async function registration(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration("/");
  if (!existing) await navigator.serviceWorker.register("/sw.js");
  return navigator.serviceWorker.ready;
}

const noSubscribe = () => () => {};

function pushSupported(): boolean {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

function subscribeStandalone(onChange: () => void) {
  const query = window.matchMedia("(display-mode: standalone)");
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** Push support, this browser's subscription, the account's devices, and app install. */
export function usePushNotifications() {
  const queryClient = useQueryClient();
  // null while rendering on the server
  const supported = useSyncExternalStore(noSubscribe, pushSupported, () => null);
  const standalone = useSyncExternalStore(
    subscribeStandalone,
    () => window.matchMedia("(display-mode: standalone)").matches,
    () => false
  );
  // Notification.permission has no change event: re-read it after asking
  const [, permissionChanged] = useReducer((n: number) => n + 1, 0);
  const permission = useSyncExternalStore<NotificationPermission>(
    noSubscribe,
    () => (pushSupported() ? Notification.permission : "default"),
    () => "default"
  );
  const [endpoint, setEndpoint] = useState<string | null>(null);
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [justInstalled, setJustInstalled] = useState(false);
  const installed = standalone || justInstalled;

  const query = useQuery({
    queryKey: QUERY_KEY,
    queryFn: () =>
      apiFetch<{
        data: { publicKey: string | null; devices: PushDevice[]; people: { id: string; name: string }[] };
      }>("/api/push").then((r) => r.data),
  });

  useEffect(() => {
    if (!pushSupported()) return;
    registration()
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => setEndpoint(sub?.endpoint ?? null))
      .catch(() => {});

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as InstallPromptEvent);
    };
    const onInstalled = () => {
      setJustInstalled(true);
      setInstallEvent(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const refresh = () => queryClient.invalidateQueries({ queryKey: QUERY_KEY });

  const enable = useMutation({
    mutationFn: async () => {
      const publicKey = query.data?.publicKey;
      if (!publicKey) throw new Error("Notificações ainda não configuradas no servidor");

      const result = await Notification.requestPermission();
      permissionChanged();
      if (result !== "granted") throw new Error("Permissão de notificação negada");

      const reg = await registration();
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(publicKey) }));

      await apiFetch("/api/push", {
        method: "POST",
        body: { subscription: sub.toJSON(), label: deviceLabel(navigator.userAgent) },
      });
      setEndpoint(sub.endpoint);
    },
    onSuccess: refresh,
  });

  const disable = useMutation({
    mutationFn: async () => {
      const reg = await registration();
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await apiFetch(`/api/push?endpoint=${encodeURIComponent(sub.endpoint)}`, { method: "DELETE" });
        await sub.unsubscribe();
      }
      setEndpoint(null);
    },
    onSuccess: refresh,
  });

  const removeDevice = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/push?id=${encodeURIComponent(id)}`, { method: "DELETE" }),
    onSuccess: refresh,
  });

  const updateDevice = useMutation({
    mutationFn: ({ id, ...changes }: DevicePreferences & { id: string }) =>
      apiFetch("/api/push", { method: "PATCH", body: { id, ...changes } }),
    // Show the change right away; refetch settles it
    onMutate: ({ id, ...changes }) => {
      queryClient.setQueryData<typeof query.data>(QUERY_KEY, (old) =>
        old && { ...old, devices: old.devices.map((d) => (d.id === id ? { ...d, ...changes } : d)) }
      );
    },
    onSettled: refresh,
  });

  const test = useMutation({
    mutationFn: () => apiFetch<{ data: { sent: number } }>("/api/push/test", { method: "POST" }),
  });

  const install = useCallback(async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
  }, [installEvent]);

  const devices = query.data?.devices ?? [];
  // Subscribed here and still known by the server
  const enabledHere = !!endpoint && devices.some((d) => d.endpoint === endpoint);

  return {
    supported,
    permission,
    enabledHere,
    endpoint,
    devices,
    people: query.data?.people ?? [],
    isLoading: query.isLoading,
    serverReady: !!query.data?.publicKey,
    enable,
    disable,
    removeDevice,
    updateDevice,
    test,
    canInstall: !!installEvent,
    installed,
    install,
  };
}
