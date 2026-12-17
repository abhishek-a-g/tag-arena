import { Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { CameraFallbackView } from '../src/components/CameraFallbackView';
import { Button } from '../src/components/Button';

describe('Camera Integration & Fallback View', () => {
  it('renders permission denied message and triggers request permission', () => {
    const onRequestPermission = jest.fn();
    const onOpenSettings = jest.fn();
    const onEnableSimulator = jest.fn();
    const onBack = jest.fn();

    let renderer: TestRenderer.ReactTestRenderer | null = null;
    act(() => {
      renderer = TestRenderer.create(
        <CameraFallbackView
          permissionState="denied"
          hasError={false}
          errorMessage={null}
          onRequestPermission={onRequestPermission}
          onOpenSettings={onOpenSettings}
          onEnableSimulator={onEnableSimulator}
          onBack={onBack}
        />
      );
    });

    expect(renderer).not.toBeNull();
    const instance = renderer as unknown as TestRenderer.ReactTestRenderer;
    const texts = instance.root.findAllByType(Text).map(t => t.props.children);

    expect(texts).toContain('OPTICAL VIEWFINDER STATUS');
    expect(texts).toContain('PERMISSION DENIED');

    // Find the grant permission button
    const buttons = instance.root.findAllByType(Button);
    const grantButton = buttons.find(b => b.props.title === 'GRANT CAMERA PERMISSION');
    expect(grantButton).toBeDefined();

    act(() => {
      grantButton?.props.onPress();
    });
    expect(onRequestPermission).toHaveBeenCalledTimes(1);
  });

  it('renders permanently denied state and displays open settings CTA', () => {
    const onRequestPermission = jest.fn();
    const onOpenSettings = jest.fn();
    const onEnableSimulator = jest.fn();
    const onBack = jest.fn();

    let renderer: TestRenderer.ReactTestRenderer | null = null;
    act(() => {
      renderer = TestRenderer.create(
        <CameraFallbackView
          permissionState="permanently_denied"
          hasError={false}
          errorMessage={null}
          onRequestPermission={onRequestPermission}
          onOpenSettings={onOpenSettings}
          onEnableSimulator={onEnableSimulator}
          onBack={onBack}
        />
      );
    });

    const instance = renderer as unknown as TestRenderer.ReactTestRenderer;
    const buttons = instance.root.findAllByType(Button);
    const settingsButton = buttons.find(b => b.props.title === 'OPEN DEVICE SETTINGS');
    expect(settingsButton).toBeDefined();

    act(() => {
      settingsButton?.props.onPress();
    });
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });

  it('allows user to bypass to simulator mode when camera is unavailable', () => {
    const onRequestPermission = jest.fn();
    const onOpenSettings = jest.fn();
    const onEnableSimulator = jest.fn();
    const onBack = jest.fn();

    let renderer: TestRenderer.ReactTestRenderer | null = null;
    act(() => {
      renderer = TestRenderer.create(
        <CameraFallbackView
          permissionState="denied"
          hasError={true}
          errorMessage="No physical optical sensor detected"
          onRequestPermission={onRequestPermission}
          onOpenSettings={onOpenSettings}
          onEnableSimulator={onEnableSimulator}
          onBack={onBack}
        />
      );
    });

    const instance = renderer as unknown as TestRenderer.ReactTestRenderer;
    const buttons = instance.root.findAllByType(Button);
    const simulatorButton = buttons.find(b => b.props.title === 'CONTINUE IN SIMULATOR MODE');
    expect(simulatorButton).toBeDefined();

    act(() => {
      simulatorButton?.props.onPress();
    });
    expect(onEnableSimulator).toHaveBeenCalledTimes(1);
  });
});
