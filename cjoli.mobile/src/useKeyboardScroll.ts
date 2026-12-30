import { useEffect, useRef, type ComponentRef } from "react";
import {
  Keyboard,
  TextInput,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollView,
} from "react-native";

// enough for the status bar, and to see what follows the field
const MARGIN = 120;

// Android does not scroll to the field hidden by the keyboard which opens
export const useKeyboardScroll = () => {
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  const offset = useRef(0);
  useEffect(() => {
    const subscription = Keyboard.addListener(
      "keyboardDidShow",
      ({ endCoordinates }) =>
        TextInput.State.currentlyFocusedInput()?.measureInWindow(
          (_x, y, _width, height) => {
            const hidden = y + height + MARGIN - endCoordinates.screenY;
            if (hidden > 0) {
              ref.current?.scrollTo({ y: offset.current + hidden });
            }
          },
        ),
    );
    return () => subscription.remove();
  }, []);
  return {
    ref,
    onScroll: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
      offset.current = nativeEvent.contentOffset.y;
    },
  };
};
