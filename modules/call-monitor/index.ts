import { requireNativeModule } from 'expo-modules-core';

const CallMonitor = requireNativeModule('CallMonitor');

export function configure(apiUrl: string, deviceToken: string, deviceId: string): void {
  CallMonitor.configure(apiUrl, deviceToken, deviceId);
}

export function getApiUrl(): string {
  return CallMonitor.getApiUrl();
}

export function getDeviceToken(): string {
  return CallMonitor.getDeviceToken();
}

export function getDeviceId(): string {
  return CallMonitor.getDeviceId();
}

export function startMonitoring(): void {
  CallMonitor.startMonitoring();
}

export function stopMonitoring(): void {
  CallMonitor.stopMonitoring();
}

export function isMonitoring(): boolean {
  return CallMonitor.isMonitoring();
}

export function forceSync(): boolean {
  return CallMonitor.forceSync();
}

export interface CallLogRecord {
  id: string;
  number: string;
  type: 'INCOMING' | 'OUTGOING' | 'MISSED' | 'REJECTED' | 'BLOCKED' | 'UNKNOWN';
  timestamp: number;
  duration: number;
  uploaded: boolean;
}

export async function getCallLogs(): Promise<CallLogRecord[]> {
  return await CallMonitor.getCallLogs();
}

export interface PermissionStatus {
  READ_CALL_LOG: boolean;
  READ_PHONE_STATE: boolean;
  POST_NOTIFICATIONS: boolean;
  allGranted: boolean;
}

export function checkPermissions(): PermissionStatus {
  const result = CallMonitor.checkPermissions();
  const readCallLog = !!result.readCallLog;
  const readPhoneState = !!result.readPhoneState;
  const postNotifications = !!result.postNotifications;

  return {
    READ_CALL_LOG: readCallLog,
    READ_PHONE_STATE: readPhoneState,
    POST_NOTIFICATIONS: postNotifications,
    allGranted: readCallLog && readPhoneState && postNotifications,
  };
}
