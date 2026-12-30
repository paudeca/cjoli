import { Button } from "@heroui/react";
import { ReactNode } from "react";
import { Trash3 } from "react-bootstrap-icons";
import { Path, useWatch } from "react-hook-form";
import Select from "react-select";
import { CJoliTitle } from "../../components/CJoliCard";
import { useSetting } from "../../hooks/useSetting";
import { Tourney } from "../../models";

interface FieldProps {
  label: string;
  name: Path<Tourney>;
  // under the field
  help?: string;
}

const Help = ({ id, children }: { id?: string; children?: string }) =>
  children && (
    <span id={id} className="mt-1 block text-sm text-gray-600">
      {children}
    </span>
  );

export const FieldGrid = ({ children }: { children: ReactNode }) => (
  <div className="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-4">
    {children}
  </div>
);

export const SettingInput = ({
  label,
  name,
  help,
  type = "text",
}: FieldProps & { type?: "text" | "number" | "datetime-local" }) => {
  const { register } = useSetting();
  return (
    <div className="min-w-0">
      <label className="flex flex-col gap-1 font-medium">
        {label}
        <input
          type={type}
          aria-describedby={help && `${name}.help`}
          className="cj-select font-normal"
          {...register(
            name,
            type == "datetime-local"
              ? // the server refuses "" for a date
                { setValueAs: (value) => value || undefined }
              : { valueAsNumber: type == "number" },
          )}
        />
      </label>
      <Help id={`${name}.help`}>{help}</Help>
    </div>
  );
};

export const SettingSwitch = ({ label, name, help }: FieldProps) => {
  const { register } = useSetting();
  return (
    <div className="sm:mt-7">
      <label className="flex min-h-11 cursor-pointer items-center gap-2 font-medium md:min-h-10">
        <input
          type="checkbox"
          role="switch"
          aria-describedby={help && `${name}.help`}
          className="size-6 accent-accent"
          {...register(name)}
        />
        {label}
      </label>
      <Help id={`${name}.help`}>{help}</Help>
    </div>
  );
};

type Value = string | number;

export interface Option {
  label: string;
  value: Value;
}

interface SelectFieldProps {
  label: string;
  options: Option[];
  value?: Value;
  onChange: (value?: Value) => void;
  isClearable?: boolean;
  help?: string;
}

export const SelectField = ({
  label,
  options,
  value,
  onChange,
  isClearable,
  help,
}: SelectFieldProps) => (
  <div className="min-w-0">
    <div className="mb-1 font-medium">{label}</div>
    <Select
      aria-label={label}
      options={options}
      value={options.find((o) => o.value == value) ?? null}
      onChange={(option) => onChange(option?.value)}
      isClearable={isClearable}
      placeholder=""
      // the cards hide what overflows
      menuPosition="fixed"
    />
    <Help>{help}</Help>
  </div>
);

// reads the form, so the value is kept when the field is closed then opened
export const SettingSelect = ({
  name,
  emptyValue,
  ...props
}: Omit<SelectFieldProps, "value" | "onChange"> & {
  name: Path<Tourney>;
  emptyValue?: Value;
}) => {
  const { control, setValue } = useSetting();
  const value = useWatch({ control, name }) as Value | undefined;
  return (
    <SelectField
      {...props}
      value={value}
      onChange={(v) =>
        setValue(name, (v ?? emptyValue) as never, { shouldDirty: true })
      }
    />
  );
};

interface SettingHeaderProps {
  title: string;
  add: string;
  onAdd: () => void;
}

export const SettingHeader = ({ title, add, onAdd }: SettingHeaderProps) => (
  <CJoliTitle className="justify-between">
    {title}
    <Button size="sm" onPress={onAdd}>
      {add}
    </Button>
  </CJoliTitle>
);

export const DeleteButton = ({
  label,
  testId,
  onPress,
}: {
  label: string;
  testId: string;
  onPress: () => void;
}) => (
  <Button
    variant="danger"
    isIconOnly
    aria-label={label}
    data-testid={testId}
    onPress={onPress}
  >
    <Trash3 />
  </Button>
);
