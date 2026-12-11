import { type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, usePinchGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

const MAX_SCALE = 5;

interface ZoomableImageProps {
  uri: string;
  style?: StyleProp<ViewStyle>;
}

export function ZoomableImage({ uri, style }: ZoomableImageProps) {
  const scale = useSharedValue(1);
  const focalX = useSharedValue(0);
  const focalY = useSharedValue(0);
  const width = useSharedValue(0);
  const height = useSharedValue(0);

  const pinch = usePinchGesture({
    onActivate: (event) => {
      'worklet';
      focalX.value = event.focalX;
      focalY.value = event.focalY;
    },
    onUpdate: (event) => {
      'worklet';
      scale.value = Math.max(1, Math.min(MAX_SCALE, event.scale));
    },
    onFinalize: () => {
      'worklet';
      scale.value = withTiming(1, { duration: 200 });
    },
  });

  const animatedStyle = useAnimatedStyle(() => {
    const offsetX = (focalX.value - width.value / 2) * (1 - scale.value);
    const offsetY = (focalY.value - height.value / 2) * (1 - scale.value);
    return {
      transform: [{ translateX: offsetX }, { translateY: offsetY }, { scale: scale.value }],
    };
  });

  return (
    <GestureDetector gesture={pinch}>
      <Animated.View
        style={[style, { zIndex: 1 }]}
        onLayout={(event) => {
          width.value = event.nativeEvent.layout.width;
          height.value = event.nativeEvent.layout.height;
        }}>
        <Animated.Image source={{ uri }} resizeMode="contain" style={[{ width: '100%', height: '100%' }, animatedStyle]} />
      </Animated.View>
    </GestureDetector>
  );
}
