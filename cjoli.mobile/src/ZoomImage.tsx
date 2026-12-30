import { useEffect, useRef, useState } from "react";
import {
  Animated,
  type GestureResponderEvent,
  PanResponder,
  StyleSheet,
  View,
} from "react-native";

interface ZoomImageProps {
  url: string;
  width: number;
  height: number;
  // back to its size when false
  isActive: boolean;
  onZoom: (isZoomed: boolean) => void;
}

const MAX_SCALE = 4;

const clamp = (value: number, max: number) =>
  Math.max(-max, Math.min(max, value));

// the center of the fingers and the space between two of them
const getFingers = ({ nativeEvent: { touches } }: GestureResponderEvent) => {
  const [a, b = a] = touches;
  return {
    count: touches.length,
    x: (a.pageX + b.pageX) / 2,
    y: (a.pageY + b.pageY) / 2,
    space: Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY),
  };
};

// pinch or tap twice to zoom: the zoom of ScrollView is only for iOS
const ZoomImage = ({
  url,
  width,
  height,
  isActive,
  onZoom,
}: ZoomImageProps) => {
  const [scale] = useState(() => new Animated.Value(1));
  const [position] = useState(() => new Animated.ValueXY());
  const current = useRef({ scale: 1, x: 0, y: 0 });
  const fingers = useRef<ReturnType<typeof getFingers>>(undefined);
  const lastTap = useRef(0);

  const move = (newScale: number, x: number, y: number) => {
    const value = Math.max(1, Math.min(MAX_SCALE, newScale));
    // the photo never leaves the screen
    current.current = {
      scale: value,
      x: clamp(x, (width * (value - 1)) / 2),
      y: clamp(y, (height * (value - 1)) / 2),
    };
    scale.setValue(value);
    position.setValue(current.current);
  };

  useEffect(() => {
    if (!isActive) move(1, 0, 0);
    // when another photo is shown
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive]);

  const isMine = (e: GestureResponderEvent) =>
    e.nativeEvent.touches.length > 1 || current.current.scale > 1;

  const [responder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponderCapture: isMine,
      onMoveShouldSetPanResponderCapture: isMine,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        fingers.current = undefined;
      },
      onPanResponderMove: (e) => {
        const now = getFingers(e);
        const last = fingers.current;
        fingers.current = now;
        // a finger was added or removed: starts again from here
        if (last?.count != now.count) return;
        const { scale, x, y } = current.current;
        move(
          now.count > 1 && last.space ? (scale * now.space) / last.space : scale,
          x + now.x - last.x,
          y + now.y - last.y,
        );
      },
    }),
  );

  const onTouchStart = (e: GestureResponderEvent) => {
    // the list must not swipe during the pinch
    if (e.nativeEvent.touches.length > 1) {
      lastTap.current = 0;
      onZoom(true);
    } else if (e.nativeEvent.timestamp - lastTap.current < 300) {
      lastTap.current = 0;
      const isZoomed = current.current.scale > 1;
      const { locationX, locationY } = e.nativeEvent;
      // on the tapped point
      move(
        isZoomed ? 1 : 2.5,
        (width / 2 - locationX) * 1.5,
        (height / 2 - locationY) * 1.5,
      );
      onZoom(!isZoomed);
    } else {
      lastTap.current = e.nativeEvent.timestamp;
    }
  };

  const onTouchEnd = (e: GestureResponderEvent) => {
    if (e.nativeEvent.touches.length == 0) onZoom(current.current.scale > 1);
  };

  return (
    <View
      style={[styles.slide, { width, height }]}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchEnd}
      {...responder.panHandlers}
    >
      <Animated.Image
        source={{ uri: url }}
        resizeMode="contain"
        style={{
          width,
          height,
          transform: [...position.getTranslateTransform(), { scale }],
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({ slide: { overflow: "hidden" } });

export default ZoomImage;
