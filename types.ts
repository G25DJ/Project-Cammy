
export interface DetectionLog {
  id: string;
  timestamp: Date;
  message: string;
  type: 'info' | 'warning' | 'critical';
}

export interface IPStatus {
  currentIp: string;
  allowedIp: string;
  isAuthorized: boolean;
  isLoading: boolean;
}

export enum AppState {
  SETUP = 'SETUP',
  MONITORING = 'MONITORING',
  DENIED = 'DENIED'
}
