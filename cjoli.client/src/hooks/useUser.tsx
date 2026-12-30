import { useCallback, useContext } from "react";
import { UserContext } from "../contexts/UserContext";
import { Match, ShareRights, User, UserConfig } from "../models";
import { UserActions } from "../contexts/actions";
import { useCJoli } from "./useCJoli";
import * as cjoliService from "../services/cjoliService";
import useUid from "./useUid";
import { useToast } from "./useToast";
import { useTranslation } from "react-i18next";

export const useUser = () => {
  const ctx = useContext(UserContext);
  const { loadRanking } = useCJoli();
  const uid = useUid();
  if (!ctx) {
    throw new Error("useUser has to be used within <UserProvider>");
  }
  const { tourney } = useCJoli();

  const { state, dispatch } = ctx;
  const loadUser = useCallback(
    (user?: User) => dispatch({ type: UserActions.LOAD_USER, payload: user }),
    [dispatch]
  );

  const loadShareRights = useCallback(
    (rights: ShareRights) =>
      dispatch({ type: UserActions.LOAD_SHARE_RIGHTS, payload: rights }),
    [dispatch]
  );

  const handleSaveUserConfig = useCallback(
    async (userConfig: UserConfig) => {
      try {
        const ranking = await cjoliService.saveUserConfig(uid, userConfig);
        loadRanking(ranking);
        const tourneyId = tourney?.id ?? userConfig.tourneyId;
        const configs = [
          ...(state.user?.configs?.filter((c) => c.tourneyId != tourneyId) ??
            []),
          { ...userConfig, tourneyId },
        ];
        loadUser({ ...state.user, configs } as User);
      } catch (error) {
        console.error("Unable to save userConfig", error);
      }
    },
    [loadRanking, loadUser, uid, state.user, tourney?.id]
  );

  const findConfig = (user?: User) => {
    const localTeam = localStorage.getItem("favoriteTeamId");
    const filteredTeamId = localStorage.getItem("filteredTeamId");
    return {
      ...(user?.configs?.find((c) => c.tourneyId == tourney?.id) ?? {
        tourneyId: 0,
        useCustomEstimate: false,
        favoriteTeamId: localTeam
          ? parseInt(localTeam)
          : uid == "cholet2026"
            ? 108
            : 0,
        isAdmin: false,
      }),
      filteredTeamId: filteredTeamId ? parseInt(filteredTeamId) : 0,
    } as UserConfig;
  };

  const isConnected = state.user;
  const { showToast } = useToast();
  const { t } = useTranslation();
  const userConfig = findConfig(state.user);

  const saveFavoriteTeam = useCallback(
    async (teamId?: number, hideNotif?: boolean) => {
      localStorage.setItem("favoriteTeamId", (teamId || 0) + "");
      if (isConnected && uid) {
        await handleSaveUserConfig({
          ...userConfig,
          favoriteTeamId: teamId || 0,
        });
      } else {
        // localStorage does not redraw the page
        loadUser(state.user);
      }
      if (!hideNotif) {
        teamId
          ? showToast("success", t("user.favoriteSaved", "Favorite team saved"))
          : showToast(
              "success",
              t("user.favoriteRemoved", "Favorite team removed")
            );
      }
    },
    [
      handleSaveUserConfig,
      uid,
      userConfig,
      showToast,
      t,
      isConnected,
      loadUser,
      state.user,
    ]
  );

  const saveFilteredTeam = useCallback((teamId: number) => {
    localStorage.setItem("filteredTeamId", teamId + "");
  }, []);

  const isRootAdmin = state.user?.role === "ADMIN";

  const isAdmin = isRootAdmin || userConfig.isAdmin;
  const rights =
    !isAdmin && state.shareRights?.uid == uid ? state.shareRights : undefined;
  // link of the scoring table
  const isTable = !!rights?.isTable;
  // links of the team managers
  const linkTeamIds = rights?.teamIds ?? [];

  return {
    ...state,
    isConnected,
    isRootAdmin,
    isAdmin,
    isTable,
    // the real scores: in simulation an admin saves a forecast
    canScore: isTable || (isAdmin && !userConfig.useCustomEstimate),
    linkTeamIds,
    getLinkTeamId: ({ teamIdA, teamIdB }: Match) =>
      linkTeamIds.find((id) => id == teamIdA || id == teamIdB),
    loadShareRights,
    findConfig,
    userConfig,
    loadUser,
    handleSaveUserConfig,
    saveFavoriteTeam,
    saveFilteredTeam,
  };
};
