import { useEffect, useRef, useState, type ComponentRef } from "react";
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
  // where to scroll once the space is added
  const target = useRef<number>(undefined);
  // under the content: else the bottom of the page stays behind the keyboard
  const [space, setSpace] = useState(0);
  useEffect(() => {
    const subscriptions = [
      Keyboard.addListener("keyboardDidHide", () => {
        target.current = undefined;
        setSpace(0);
      }),
      Keyboard.addListener("keyboardDidShow", ({ endCoordinates }) => {
        setSpace(endCoordinates.height);
        TextInput.State.currentlyFocusedInput()?.measureInWindow(
          (_x, y, _width, height) => {
            const hidden = y + height + MARGIN - endCoordinates.screenY;
            if (hidden > 0) {
              target.current = offset.current + hidden;
              ref.current?.scrollTo({ y: target.current });
            }
          },
        );
      }),
    ];
    return () => subscriptions.forEach((s) => s.remove());
  }, []);
  return {
    ref,
    space,
    onContentSizeChange: () => {
      if (target.current === undefined) return;
      ref.current?.scrollTo({ y: target.current });
      target.current = undefined;
    },
    onScroll: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
      offset.current = nativeEvent.contentOffset.y;
    },
  };
};
