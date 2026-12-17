export type CameraPermissionState = 'undetermined' | 'granted' | 'denied' | 'permanently_denied';

export interface CameraServiceState {
  permissionState: CameraPermissionState;
  isReady: boolean;
  hasError: boolean;
  errorMessage: string | null;
  facing: 'back';
  isSimulatorFallback: boolean;
  requestPermission: () => Promise<boolean>;
  openSystemSettings: () => Promise<void>;
  enableSimulatorFallback: () => void;
  onCameraReady: () => void;
  onCameraMountError: (error: { message: string }) => void;
}
