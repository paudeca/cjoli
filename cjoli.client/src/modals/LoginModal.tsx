import { useTranslation } from "react-i18next";
import CJoliModal, { Field } from "../components/CJoliModal";
import { useCJoli } from "../hooks/useCJoli";
import { useToast } from "../hooks/useToast";
import useUid from "../hooks/useUid";
import { useUser } from "../hooks/useUser";
import { User } from "../models";
import * as cjoliService from "../services/cjoliService";
import { memo, useState } from "react";

type UserLogin = User & { passwordConfirm?: string };

// connects, or creates the account
const LoginModal = () => {
  const { loadRanking } = useCJoli();
  const { loadUser } = useUser();
  const { showToast } = useToast();
  const uid = useUid();
  const { t } = useTranslation();
  const [isNew, setIsNew] = useState(false);

  const fields: Field<UserLogin>[] = [
    {
      id: "login",
      label: t("login.form.login", "Login"),
      type: "text",
      required: true,
      autoFocus: true,
    },
    {
      id: "password",
      label: t("login.form.password", "Password"),
      type: "password",
      required: true,
    },
  ];
  if (isNew) {
    fields.push({
      id: "passwordConfirm",
      label: t("login.form.confirmPassword", "Confirm Password"),
      type: "password",
      required: true,
      validate: "password",
    });
  }
  const onSubmit = async (user: User) => {
    const result = await (isNew
      ? cjoliService.register(user)
      : cjoliService.login(user));
    if (!result) {
      showToast(
        "danger",
        isNew
          ? t("login.error.register", "Unable to register account")
          : t("login.error.invalidLogin", "Invalid login"),
      );
      return false;
    } else {
      user = await cjoliService.getUser();
      loadUser(user);
      if (uid) {
        const ranking = await cjoliService.getRanking(uid);
        loadRanking(ranking);
      }
      if (isNew) {
        showToast("success", t("login.success.register", "Account created"));
        setIsNew(false);
      }
      return true;
    }
  };
  return (
    <CJoliModal<UserLogin>
      id="login"
      title={
        isNew
          ? t("login.title.register", "Register")
          : t("login.title.login", "Login")
      }
      fields={fields}
      onSubmit={onSubmit}
    >
      <p className="text-sm text-gray-600">
        {t(
          "login.purpose",
          "An account is used to make forecasts and to keep your favorite team on all your devices.",
        )}
      </p>
      <button
        type="button"
        className="min-h-10 cursor-pointer self-start font-semibold underline"
        onClick={() => setIsNew(!isNew)}
      >
        {isNew
          ? t("login.hasAccount", "I already have an account")
          : t("login.create", "Create an account")}
      </button>
    </CJoliModal>
  );
};

export const LoginModalMemo = memo(LoginModal);

export default LoginModalMemo;
