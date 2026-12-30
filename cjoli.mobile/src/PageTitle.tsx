import {
  Image,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ColorValue,
} from "react-native";

interface PageTitleProps {
  children: string;
  tintColor?: ColorValue;
  // of the tourney, the icon of the app by default
  logo?: string;
}

// recalls the app or the tourney on each page, next to its title
const PageTitle = ({ children, tintColor, logo }: PageTitleProps) => (
  <View
    style={[
      styles.page,
      // the header does not cut it: the back arrow before, « Partager » after
      { maxWidth: useWindowDimensions().width - 180 },
    ]}
  >
    {logo ? (
      <View style={styles.tourney}>
        <Image
          source={{ uri: logo }}
          style={styles.tourneyLogo}
          resizeMode="contain"
        />
      </View>
    ) : (
      <Image source={require("../assets/icon.png")} style={styles.logo} />
    )}
    <Text
      accessibilityRole="header"
      numberOfLines={1}
      style={[styles.title, { color: tintColor }]}
    >
      {children}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  page: { alignItems: "center", flexDirection: "row", flexShrink: 1, gap: 8 },
  logo: { borderRadius: 6, height: 28, width: 28 },
  // on white: the header has the colors of a team
  tourney: {
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 16,
    height: 32,
    justifyContent: "center",
    width: 32,
  },
  tourneyLogo: { height: 24, width: 24 },
  title: { flexShrink: 1, fontSize: 18, fontWeight: "600" },
});

export default PageTitle;
