import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Keyboard, type View } from "react-native";

// the height of the view hidden by the keyboard: Android draws the keyboard over the screen
export const useKeyboardSpace = () => {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [space, setSpace] = useState(0);
  useEffect(() => {
    const subscriptions = [
      Keyboard.addListener("keyboardDidShow", ({ endCoordinates }) =>
        ref.current?.measureInWindow((_x, y, _width, height) =>
          setSpace(Math.max(0, y + height - endCoordinates.screenY)),
        ),
      ),
      Keyboard.addListener("keyboardDidHide", () => setSpace(0)),
    ];
    return () => subscriptions.forEach((s) => s.remove());
  }, []);
  return { ref, space };
};
