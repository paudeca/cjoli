import { Image } from "react-native";

interface StarProps {
  isEmpty?: boolean;
  color?: string;
  size?: number;
  // read by the screen reader, when no text says it
  label?: string;
}

// my team. Same drawing as StarIcon on the website
const Star = ({ isEmpty, color = "#d97706", size = 18, label }: StarProps) => (
  <Image
    source={
      isEmpty
        ? require("../assets/star-outline.png")
        : require("../assets/star.png")
    }
    accessibilityLabel={label}
    tintColor={color}
    style={{ height: size, width: size }}
  />
);

export default Star;
