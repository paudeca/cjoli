import { StyleSheet, Text, TextInput, type TextInputProps } from "react-native";

interface TextFieldProps extends TextInputProps {
  label: string;
}

const TextField = ({ label, ...props }: TextFieldProps) => (
  <>
    <Text style={styles.label}>{label}</Text>
    <TextInput
      accessibilityLabel={label}
      style={styles.input}
      autoCapitalize="none"
      autoCorrect={false}
      {...props}
    />
  </>
);

const styles = StyleSheet.create({
  label: { fontWeight: "600" },
  input: {
    borderColor: "#9ca3af",
    borderRadius: 8,
    borderWidth: 1,
    color: "black",
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 12,
  },
});

export default TextField;
