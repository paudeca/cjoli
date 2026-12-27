import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, expect, it } from "vitest";
import NumberSelect from "../NumberSelect";

let value: number | undefined;
const Page = () => {
  const [number, setNumber] = useState<number>();
  value = number;
  return (
    <NumberSelect
      id="player"
      label="player"
      options={[
        { label: "12 Le Roy", value: 12 },
        { label: "9 Dupont", value: 9 },
      ]}
      value={number}
      onChange={setNumber}
    />
  );
};

const type = (text: string) => {
  const input = screen.getByLabelText("player");
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: text } });
  return input;
};
const enter = (input: HTMLElement) =>
  fireEvent.keyDown(input, { key: "Enter", keyCode: 13 });

beforeEach(() => {
  render(<Page />);
});

it("chooses a player by the name", () => {
  enter(type("dup"));
  expect(value).toBe(9);
  screen.getByText("9 Dupont");
});

it("keeps the typed number, not the first player starting with it", () => {
  enter(type("1"));
  expect(value).toBe(1);
  screen.getByText("#1");
});

it("finds the player of a typed number", () => {
  enter(type("12"));
  expect(value).toBe(12);
  screen.getByText("12 Le Roy");
});

it("keeps a number typed without Enter", () => {
  fireEvent.blur(type("22"));
  expect(value).toBe(22);
});

it("keeps the chosen player when the field is left", () => {
  const input = type("1");
  fireEvent.click(screen.getByText("12 Le Roy"));
  fireEvent.blur(input);
  expect(value).toBe(12);
});

it("ignores an unknown name", () => {
  const input = type("abc");
  enter(input);
  fireEvent.blur(input);
  expect(value).toBeUndefined();
});
