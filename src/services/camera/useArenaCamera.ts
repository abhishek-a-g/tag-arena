import { useState, useCallback, useMemo } from 'react';
import { Linking } from 'react-native';
import { useCameraPermissions, PermissionStatus } from 'expo-camera';
import type { CameraPermissionState, CameraServiceState } from './types';

export function useArenaCamera(): CameraServiceState {
  const [permission, requestExpoPermission] = useCameraPermissions();
  const [isReady, setIsReady] = useState<boolean>(false);
  const [hasError, setHasError] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSimulatorFallback, setIsSimulatorFallback] = useState<boolean>(false);

  // Compute permission state
  const permissionState: CameraPermissionState = useMemo(() => {
    if (!permission) return 'undetermined';
    if (permission.granted || permission.status === PermissionStatus.GRANTED) {
      return 'granted';
    }
    if (!permission.canAskAgain) {
      return 'permanently_denied';
    }
    if (permission.status === PermissionStatus.DENIED) {
      return 'denied';
    }
    return 'undetermined';
  }, [permission]);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    try {
      const response = await requestExpoPermission();
      return response.granted;
    } catch (err) {
      setHasError(true);
      setErrorMessage(err instanceof Error ? err.message : 'Failed to request camera permission');
      return false;
    }
  }, [requestExpoPermission]);

  const openSystemSettings = useCallback(async (): Promise<void> => {
    try {
      await Linking.openSettings();
    } catch (err) {
      setHasError(true);
      setErrorMessage(err instanceof Error ? err.message : 'Could not open system settings');
    }
  }, []);

  const enableSimulatorFallback = useCallback((): void => {
    setIsSimulatorFallback(true);
  }, []);

  const onCameraReady = useCallback((): void => {
    setIsReady(true);
    setHasError(false);
    setErrorMessage(null);
  }, []);

  const onCameraMountError = useCallback((error: { message: string }): void => {
    setIsReady(false);
    setHasError(true);
    setErrorMessage(error.message || 'Camera mount error occurred');
  }, []);

  return {
    permissionState,
    isReady,
    hasError,
    errorMessage,
    facing: 'back',
    isSimulatorFallback,
    requestPermission,
    openSystemSettings,
    enableSimulatorFallback,
    onCameraReady,
    onCameraMountError,
  };
}
