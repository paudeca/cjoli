import { Button, Input, Label, Spinner } from "@heroui/react";
import axios from "axios";
import { FormEvent, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import CJoliCard, { CJoliTitle } from "../../components/CJoliCard";
import TeamSelect from "../../components/TeamSelect";
import { useCJoli } from "../../hooks/useCJoli";
import { useToast } from "../../hooks/useToast";
import useUid from "../../hooks/useUid";
import { useUser } from "../../hooks/useUser";
import { User, UserConfig } from "../../models";
import * as cjoliService from "../../services/cjoliService";
import * as forecastService from "../../services/forecastService";

// a pseudonym and a team, or the code of a player who comes back
const JoinForm = () => {
  const { tourney, loadRanking } = useCJoli();
  const { userConfig, loadUser } = useUser();
  const { showToast } = useToast();
  const uid = useUid();
  const { t } = useTranslation();
  const teams = tourney?.teams ?? [];
  const [hasCode, setHasCode] = useState(false);
  const [login, setLogin] = useState("");
  const [code, setCode] = useState("");
  const [teamId, setTeamId] = useState(
    teams.find((team) => team.id == userConfig.favoriteTeamId)?.id,
  );
  const [running, setRunning] = useState(false);

  const connect = async (password: string) => {
    if (!(await cjoliService.login({ login, password } as User))) {
      showToast(
        "danger",
        t("forecast.wrongCode", "This nickname and this code do not match"),
      );
      return false;
    }
    return true;
  };

  const play = async () => {
    if (hasCode) {
      if (!(await connect(code))) return;
      loadRanking(await cjoliService.getRanking(uid));
    } else {
      const player = await forecastService.createPlayer(login);
      if (!(await connect(player.password))) return;
      localStorage.setItem("favoriteTeamId", `${teamId}`);
      loadRanking(
        await cjoliService.saveUserConfig(uid, {
          tourneyId: tourney!.id,
          favoriteTeamId: teamId,
          useCustomEstimate: false,
        } as UserConfig),
      );
    }
    // the last step: it removes this form
    loadUser(await cjoliService.getUser());
  };

  const getError = (error: unknown) => {
    const status = axios.isAxiosError(error) && error.response?.status;
    if (status == 409) {
      return t("forecast.taken", "This nickname is already used");
    }
    return status == 400
      ? t("forecast.badName", "Choose another nickname, 2 to 20 characters")
      : t("matchSheet.error", "Not saved, check the connection and try again");
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setRunning(true);
    try {
      await play();
    } catch (error) {
      showToast("danger", getError(error));
    } finally {
      setRunning(false);
    }
  };

  return (
    <CJoliCard className="mb-3 overflow-visible p-3">
      <CJoliTitle className="mb-1">
        {hasCode
          ? t("forecast.comeBack", "Get my points back")
          : t("forecast.join", "Guess the scores")}
      </CJoliTitle>
      <form className="flex flex-col gap-3" onSubmit={submit}>
        {!hasCode && (
          <p className="text-gray-600">
            <Trans i18nKey="forecast.joinHelp">
              A nickname and your team are enough, no password
            </Trans>
          </p>
        )}
        <div className="flex flex-col gap-1">
          <Label htmlFor="nickname">
            <Trans i18nKey="forecast.nickname">Nickname</Trans>
          </Label>
          <Input
            id="nickname"
            variant="secondary"
            className="text-base"
            maxLength={hasCode ? undefined : 20}
            autoComplete="nickname"
            value={login}
            onChange={(e) => setLogin(e.target.value)}
          />
        </div>
        {hasCode ? (
          <div className="flex flex-col gap-1">
            <Label htmlFor="code">
              <Trans i18nKey="forecast.codeOrPassword">Code or password</Trans>
            </Label>
            <Input
              id="code"
              variant="secondary"
              className="text-base"
              autoComplete="off"
              autoCapitalize="none"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <Label>
              <Trans i18nKey="forecast.team">Your team</Trans>
            </Label>
            <TeamSelect
              teams={teams}
              value={teamId}
              onChangeTeam={(team) => setTeamId(team?.id)}
              placeholder={t("team.choose", "Choose your team")}
              label={t("forecast.team", "Your team")}
              isClearable={false}
            />
          </div>
        )}
        <Button
          type="submit"
          className="w-full"
          isPending={running}
          isDisabled={
            login.trim().length < 2 || (hasCode ? !code.trim() : !teamId)
          }
        >
          {running && <Spinner size="sm" color="current" />}
          <Trans i18nKey="forecast.play">Play</Trans>
        </Button>
        <button
          type="button"
          className="min-h-10 cursor-pointer self-start font-semibold underline"
          onClick={() => setHasCode(!hasCode)}
        >
          {hasCode
            ? t("forecast.newPlayer", "I have never played")
            : t("forecast.hasCode", "I already have a code")}
        </button>
      </form>
    </CJoliCard>
  );
};

export default JoinForm;
