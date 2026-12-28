import { File, Paths } from "expo-file-system";

// small text files kept on the phone. The app still works when they fail
export const readFile = (name: string) => {
  try {
    const file = new File(Paths.document, name);
    return file.exists ? file.textSync() : undefined;
  } catch (error) {
    console.warn(`${name} is not read`, error);
    return undefined;
  }
};

export const writeFile = (name: string, text: string) => {
  try {
    new File(Paths.document, name).writeSync(text);
  } catch (error) {
    console.warn(`${name} is not saved`, error);
  }
};
