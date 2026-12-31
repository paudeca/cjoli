import { useTranslation } from "react-i18next";
import CJoliModal, { Field } from "../components/CJoliModal";
import { useToast } from "../hooks/useToast";
import { User } from "../models";
import * as cjoliService from "../services/cjoliService";

type UserUpdate = User & { currentPassword: string; passwordConfirm: string };

const UpdateModal = () => {
  const { showToast } = useToast();
  const { t } = useTranslation();

  const fields: Field<UserUpdate>[] = [
    {
      id: "currentPassword",
      label: t("login.form.currentPassword", "Current password"),
      type: "password",
      required: true,
      autoFocus: false,
    },
    {
      id: "password",
      label: t("login.form.newPassword", "New password"),
      type: "password",
      required: true,
    },
    {
      id: "passwordConfirm",
      label: t("login.form.confirmPassword", "Confirm Password"),
      type: "password",
      required: true,
      validate: "password",
    },
  ];
  const onSubmit = async (user: User) => {
    const result = await cjoliService.update(user);
    if (!result) {
      showToast(
        "danger",
        t(
          "login.error.password",
          "Password not changed: check the current one",
        ),
      );
      return false;
    } else {
      showToast("success", t("login.success.update", "Account updated"));
      return true;
    }
  };
  return (
    <CJoliModal
      id="update"
      title={t("login.title.update", "Update")}
      fields={fields}
      onSubmit={onSubmit}
    />
  );
};

export default UpdateModal;
