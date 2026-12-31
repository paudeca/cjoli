import { Button, Input, Label, Modal, Spinner, TextArea } from "@heroui/react";
import { useForm, SubmitHandler, FieldValues, Path } from "react-hook-form";
import { ReactNode, useEffect, useState } from "react";
import { useModal } from "../hooks/useModal";
import { Trans, useTranslation } from "react-i18next";
import CreatableSelect from "react-select/creatable";
import Select, { SingleValue } from "react-select";
import BaseModal from "../modals/BaseModal";
import NumberSelect from "./NumberSelect";

export interface Field<T extends FieldValues> {
  id: Path<T>;
  label: string;
  type:
    | "text"
    | "password"
    | "date"
    | "datetime-local"
    | "number"
    | "select"
    | "switch"
    | "textarea";
  required?: boolean;
  validate?: Path<T>;
  autoFocus?: boolean;
  max?: number;
  creatable?: boolean;
  options?: { label: string; value: string | number }[];
  onChange?: (value?: string) => void;
  testId?: string;
}

interface CJoliModalProps<T extends FieldValues> {
  id: string;
  title: string;
  fields: Field<T>[];
  onSubmit: (data: T) => Promise<boolean>;
  values?: Partial<T>;
  // under the fields
  children?: ReactNode;
}

const CJoliModal = <T extends FieldValues>({
  id,
  title,
  fields,
  onSubmit,
  values,
  children,
}: CJoliModalProps<T>) => {
  const { show, setShow } = useModal(id);
  const { t } = useTranslation();

  const {
    register,
    setValue,
    handleSubmit,
    formState: { errors },
    resetField,
    watch,
    setFocus,
  } = useForm<T>({ values: values as T });

  const [running, setRunning] = useState(false);

  const focusField = fields.find((f) => f.autoFocus);
  const focusId = focusField?.id;
  // the typed number replaces the default one
  const shouldSelect = focusField?.type == "number";
  useEffect(() => {
    focusId && show && setFocus(focusId, { shouldSelect });
  }, [focusId, shouldSelect, show, setFocus]);

  useEffect(() => {
    if (show) {
      fields.forEach((f) => resetField(f.id));
      setRunning(false);
    }
    // only when the modal opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  const submit: SubmitHandler<T> = async (data) => {
    setRunning(true);
    try {
      if (await onSubmit(data)) {
        setShow(false);
      }
    } finally {
      setRunning(false);
    }
  };

  const registerField = (f: Field<T>) =>
    register(f.id, {
      required: f.required ? t("error.required", { field: f.label }) : false,
      validate: (value) =>
        f.validate && watch(f.validate) !== value
          ? t("error.invalid", { field: f.label })
          : undefined,
      // the server refuses "" for a date
      setValueAs: (value) =>
        value === "" && f.type.startsWith("date") ? undefined : value,
    });

  const createInput = (f: Field<T>) => {
    if (f.type == "number" && f.options?.length) {
      return (
        <NumberSelect
          id={f.id}
          label={f.label}
          options={f.options}
          value={watch(f.id)}
          onChange={(value) =>
            setValue(f.id, value as Parameters<typeof setValue>[1])
          }
        />
      );
    }
    switch (f.type) {
      case "select": {
        const onChange = (
          v: SingleValue<{ label: string; value: string | number }>,
        ) => {
          setValue(f.id, v?.value as Parameters<typeof setValue>[1], {
            shouldValidate: !!errors[f.id],
          });
          f.onChange && f.onChange(v?.value as string | undefined);
        };
        // no ref to give: only for the validation
        registerField(f);
        const SelectType = f.creatable ? CreatableSelect : Select;
        return (
          <SelectType
            options={f.options}
            onChange={onChange}
            isClearable
            placeholder={t("setting.choose", "Choose")}
            noOptionsMessage={() => t("setting.noOption", "No choice")}
            formatCreateLabel={(text: string) =>
              `${t("setting.create", "Create")} "${text}"`
            }
            defaultValue={f.options?.find(
              (o) => values && o.value == values[f.id],
            )}
            aria-label={f.label}
          />
        );
      }
      case "switch":
        return (
          <input
            id={f.id}
            type="checkbox"
            role="switch"
            className="size-6 accent-accent"
            {...registerField(f)}
          />
        );
      case "textarea":
        return (
          <TextArea
            id={f.id}
            rows={5}
            maxLength={f.max}
            variant="secondary"
            className="text-base"
            {...registerField(f)}
          />
        );
      default:
        return (
          <Input
            id={f.id}
            type={f.type}
            max={f.max}
            data-testid={f.testId}
            aria-invalid={!!errors[f.id]}
            variant="secondary"
            className="text-base"
            {...registerField(f)}
          />
        );
    }
  };

  return (
    <BaseModal
      show={show}
      onClose={() => setShow(false)}
      title={title}
      isStatic
    >
      <form
        onSubmit={(e) => {
          // React also sends the event to a form around the modal
          e.stopPropagation();
          return handleSubmit(submit)(e);
        }}
      >
        <Modal.Body className="flex flex-col gap-4 overflow-visible">
          {fields.map((f) => (
            <div
              key={f.id}
              className={
                f.type == "switch"
                  ? "flex flex-row-reverse items-center justify-end gap-2"
                  : "flex flex-col gap-1"
              }
            >
              <Label htmlFor={f.id}>{f.label}</Label>
              {createInput(f)}
              {errors[f.id] && (
                <span role="alert" className="text-sm text-danger">
                  {errors[f.id]?.message as string}
                </span>
              )}
            </div>
          ))}
          {children}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="tertiary" onPress={() => setShow(false)}>
            <Trans i18nKey="button.cancel">Cancel</Trans>
          </Button>
          <Button type="submit" isPending={running}>
            {running && <Spinner size="sm" color="current" />}
            <Trans i18nKey="button.submit">Submit</Trans>
          </Button>
        </Modal.Footer>
      </form>
    </BaseModal>
  );
};

export default CJoliModal;
