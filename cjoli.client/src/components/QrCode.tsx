import { QRCodeSVG } from "qrcode.react";

// the size comes from the className
const QrCode = ({
  value,
  label,
  className = "",
}: {
  value: string;
  label: string;
  className?: string;
}) => (
  <QRCodeSVG
    value={value}
    title={label}
    role="img"
    // the white border the readers need
    marginSize={2}
    className={className}
  />
);

export default QrCode;
