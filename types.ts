export type UserRole = 'ADMIN' | 'STAFF';
export type UserStatus = 'APPROVED' | 'PENDING';

export interface User {
  id: string;
  username: string;
  password?: string;
  name: string;
  role: UserRole;
  dailySalary?: number; // Added for customizable salary
  status?: UserStatus; // Added for approval workflow
}

export interface AttendanceRecord {
  id: string;
  staffName: string;
  timestamp: Date;
  photoUrl: string;
  type: 'CLOCK_IN' | 'CLOCK_OUT';
  aiGreeting?: string;
  isSyncing: boolean;
  location?: {
    latitude: number;
    longitude: number;
  };
  address?: string; // Added for readable location
}

export enum CameraStatus {
  IDLE,
  ACTIVE,
  CAPTURING,
  ERROR,
  DENIED
}