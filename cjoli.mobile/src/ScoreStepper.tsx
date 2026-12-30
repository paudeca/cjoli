import { Pressable, StyleSheet, Text, View } from "react-native";

const MAX = 100;

const ScoreStepper = ({
  name,
  value,
  onChange,
}: {
  name: string;
  value: number;
  onChange: (value: number) => void;
}) => (
  <View style={styles.stepper}>
    {[-1, 1].map((step) => {
      const isDisabled = value + step < 0 || value + step > MAX;
      const button = (
        <Pressable
          key={step}
          accessibilityRole="button"
          accessibilityLabel={`${step > 0 ? "+1" : "-1"} ${name}`}
          disabled={isDisabled}
          style={[styles.step, isDisabled && styles.disabled]}
          onPress={() => onChange(value + step)}
        >
          <Text style={styles.sign}>{step > 0 ? "+" : "−"}</Text>
        </Pressable>
      );
      return step < 0 ? (
        button
      ) : (
        <View key={step} style={styles.stepper}>
          <Text accessibilityLabel={`${name} : ${value}`} style={styles.value}>
            {value}
          </Text>
          {button}
        </View>
      );
    })}
  </View>
);

const styles = StyleSheet.create({
  stepper: { alignItems: "center", flexDirection: "row" },
  step: {
    alignItems: "center",
    backgroundColor: "#e5e7eb",
    borderRadius: 24,
    height: 48,
    justifyContent: "center",
    width: 48,
  },
  disabled: { opacity: 0.4 },
  sign: { fontSize: 24, fontWeight: "bold" },
  value: { fontSize: 24, fontWeight: "bold", textAlign: "center", width: 48 },
});

export default ScoreStepper;
