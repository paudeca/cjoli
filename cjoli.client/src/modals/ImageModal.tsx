import { useModal } from "../hooks/useModal";
import BaseModal from "./BaseModal";

const ImageModal = () => {
  const { show, setShow, data } = useModal<string>("image");

  return (
    <BaseModal
      show={show}
      onClose={() => setShow(false)}
      title="Image"
      hideTitle
      size="lg"
    >
      <img
        className="w-full"
        src={data}
        alt=""
        onClick={() => setShow(false)}
      />
    </BaseModal>
  );
};

export default ImageModal;
