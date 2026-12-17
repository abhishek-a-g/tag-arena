import { TouchableOpacity, Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { Button } from '../src/components/Button';
import { Badge } from '../src/components/Badge';
import { Card } from '../src/components/Card';
import { Reticle } from '../src/components/Reticle';

describe('Reusable UI Components', () => {
  describe('Button', () => {
    it('renders title correctly and handles press events', () => {
      const onPressMock = jest.fn();
      let testRenderer: TestRenderer.ReactTestRenderer | null = null;

      act(() => {
        testRenderer = TestRenderer.create(
          <Button title="ENGAGE TARGET" onPress={onPressMock} variant="primary" size="md" />
        );
      });

      expect(testRenderer).not.toBeNull();
      const instance = testRenderer as unknown as TestRenderer.ReactTestRenderer;
      const textNode = instance.root.findByType(Text);
      expect(textNode.props.children).toBe('ENGAGE TARGET');

      const touchable = instance.root.findByType(TouchableOpacity);
      act(() => {
        touchable.props.onPress();
      });

      expect(onPressMock).toHaveBeenCalledTimes(1);
    });

    it('does not fire onPress when disabled', () => {
      const onPressMock = jest.fn();
      let testRenderer: TestRenderer.ReactTestRenderer | null = null;

      act(() => {
        testRenderer = TestRenderer.create(
          <Button title="DISABLED BUTTON" onPress={onPressMock} disabled={true} />
        );
      });

      const instance = testRenderer as unknown as TestRenderer.ReactTestRenderer;
      const touchable = instance.root.findByType(TouchableOpacity);
      expect(touchable.props.accessibilityState.disabled).toBe(true);
      expect(touchable.props.disabled).toBe(true);
    });
  });

  describe('Badge', () => {
    it('renders label with appropriate styling variant', () => {
      let testRenderer: TestRenderer.ReactTestRenderer | null = null;

      act(() => {
        testRenderer = TestRenderer.create(<Badge label="CONNECTED" variant="success" size="sm" />);
      });

      const instance = testRenderer as unknown as TestRenderer.ReactTestRenderer;
      const textNode = instance.root.findByType(Text);
      expect(textNode.props.children).toBe('CONNECTED');
    });
  });

  describe('Card', () => {
    it('renders title, subtitle and body content', () => {
      let testRenderer: TestRenderer.ReactTestRenderer | null = null;

      act(() => {
        testRenderer = TestRenderer.create(
          <Card title="TACTICAL CARD" subtitle="SYSTEM STATUS">
            <Text testID="card-child">CARD BODY CONTENT</Text>
          </Card>
        );
      });

      const instance = testRenderer as unknown as TestRenderer.ReactTestRenderer;
      const texts = instance.root.findAllByType(Text);
      const textContents = texts.map(t => t.props.children);

      expect(textContents).toContain('TACTICAL CARD');
      expect(textContents).toContain('SYSTEM STATUS');
      expect(textContents).toContain('CARD BODY CONTENT');
    });
  });

  describe('Reticle', () => {
    it('renders reticle in standard and locked state', () => {
      let testRenderer: TestRenderer.ReactTestRenderer | null = null;

      act(() => {
        testRenderer = TestRenderer.create(<Reticle size={180} locked={false} />);
      });

      expect(testRenderer).not.toBeNull();

      act(() => {
        testRenderer = TestRenderer.create(<Reticle size={180} locked={true} />);
      });

      expect(testRenderer).not.toBeNull();
    });
  });
});
