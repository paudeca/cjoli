import { ReactNode, useEffect, useState } from "react";
import { Button } from "@heroui/react";
import { scroller, scrollSpy } from "react-scroll";

// keeps the target below the sticky header
const HEADER_OFFSET = -90;

interface ScrollButtonProps {
  to: string;
  icon: ReactNode;
  down: boolean;
  label: string;
}
const ScrollButton = ({ to, icon, down, label }: ScrollButtonProps) => {
  const [show, setShow] = useState(down);
  useEffect(() => {
    scrollSpy.mount(document);
    scrollSpy.addSpyHandler((_x: number, y: number) => {
      const c = scroller.get(to);
      const maxy = Math.round(
        c ? c.getBoundingClientRect().top + window.scrollY : 0,
      );
      setShow(down ? y <= maxy : y > maxy);
    }, document);

    return () => {
      scrollSpy.unmount(null, null);
    };
  }, [to, down]);
  return (
    show && (
      <Button
        isIconOnly
        onPress={() => scroller.scrollTo(to, { offset: HEADER_OFFSET })}
        aria-label={label}
        data-testid="scroll"
        variant="secondary"
        className="shadow-lg"
      >
        {icon}
      </Button>
    )
  );
};

export default ScrollButton;
