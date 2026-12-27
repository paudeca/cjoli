import { useRef } from "react";
import { useTranslation } from "react-i18next";
import CreatableSelect from "react-select/creatable";

type Option = { label: string; value: string | number };

const isNumber = (text: string) => /^\d{1,3}$/.test(text);

interface NumberSelectProps {
  id: string;
  label: string;
  options: Option[];
  value?: string | number | null;
  onChange: (value?: number) => void;
}

// a number: chosen in the list by its name, or typed
const NumberSelect = ({
  id,
  label,
  options,
  value,
  onChange,
}: NumberSelectProps) => {
  const { t } = useTranslation();
  const typed = useRef("");
  const hint = t("matchSheet.playerHint", "Name or number");
  const hasValue = value !== undefined && value !== null && value !== "";

  return (
    <CreatableSelect<Option>
      inputId={id}
      aria-label={label}
      placeholder={hint}
      noOptionsMessage={() => hint}
      isClearable
      options={[...options].sort((a, b) => Number(a.value) - Number(b.value))}
      value={
        hasValue
          ? (options.find((o) => o.value == value) ?? {
              label: `#${value}`,
              value,
            })
          : null
      }
      onChange={(option) => onChange(option ? Number(option.value) : undefined)}
      // first: Enter keeps the number 1, and does not choose the 12
      createOptionPosition="first"
      formatCreateLabel={(text) => `#${text}`}
      isValidNewOption={(text) =>
        isNumber(text) && !options.some((o) => o.value == Number(text))
      }
      filterOption={({ label, value }, text) =>
        isNumber(text)
          ? `${value}`.startsWith(text)
          : label.toLowerCase().includes(text.trim().toLowerCase())
      }
      onInputChange={(text) => {
        typed.current = text;
      }}
      // a number typed without Enter is kept
      onBlur={() => isNumber(typed.current) && onChange(Number(typed.current))}
    />
  );
};

export default NumberSelect;
