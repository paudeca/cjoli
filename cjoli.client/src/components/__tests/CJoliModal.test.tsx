import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ModalContext } from "../../contexts/ModalContext";
import CJoliModal from "../CJoliModal";

const spinner = () => document.querySelector('[data-slot="spinner"]');

it("shows a spinner while the submit is running", async () => {
  // jsdom has no CSS.escape, used by react-aria
  vi.stubGlobal("CSS", { escape: (value: string) => value });
  let finish: (result: boolean) => void = () => {};
  const onSubmit = () => new Promise<boolean>((resolve) => (finish = resolve));
  render(
    <ModalContext.Provider
      value={{
        show: { test: true },
        setShow: () => {},
        data: {},
        setData: () => {},
      }}
    >
      <CJoliModal id="test" title="test" fields={[]} onSubmit={onSubmit} />
    </ModalContext.Provider>,
  );
  expect(spinner()).toBeNull();

  await act(async () => {
    fireEvent.submit(document.querySelector("form")!);
  });
  expect(spinner()).not.toBeNull();
  expect(screen.getByRole("dialog")).toBeTruthy();

  await act(async () => finish(false));
  expect(spinner()).toBeNull();
});
