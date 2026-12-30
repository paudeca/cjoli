import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useApi } from "../../hooks/useApi";
import { useToast } from "../../hooks/useToast";
import { Tourney } from "../../models";

// the settings of the tourney, which never lose what is typed
export const useSettingForm = (tourney?: Tourney) => {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { saveTourney } = useApi();
  const { mutateAsync } = useMutation(saveTourney({}));
  const form = useForm<Tourney>({
    values: tourney,
    // a score saved meanwhile loads the tourney again
    resetOptions: { keepDirtyValues: true },
  });
  const { getValues, formState } = form;
  // the library adds the resetOptions to each reset
  const reset = (saved?: Tourney) =>
    form.reset(saved, { keepDirtyValues: false });
  // not isDirty: a field without value in the tourney is always different
  const hasChanges = Object.keys(formState.dirtyFields).length > 0;

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
      return true;
    } catch {
      showToast(
        "danger",
        t("matchSheet.error", "Not saved, check the connection and try again"),
      );
      return false;
    }
  };
  const save = (change = (tourney: Tourney) => tourney) =>
    run(async () => {
      reset(await mutateAsync(change(getValues())));
      showToast("success", t("setting.saved", "Tourney updated"));
    });
  // the server answers with its own tourney: save the typed values before
  const saveBefore = async (action: () => Promise<unknown>) =>
    (!hasChanges || (await save())) && run(action);

  return { ...form, reset, hasChanges, save, saveBefore, run };
};
