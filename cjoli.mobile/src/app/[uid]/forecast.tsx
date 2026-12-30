import { useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import type { Match } from "../../../../cjoli.client/src/models";
import type { Forecast } from "../../../../cjoli.client/src/models/Forecast";
import ForecastRankings from "../../ForecastRankings";
import ForecastRow from "../../ForecastRow";
import { canPlay, countToFill, getOpenDays, plural } from "../../forecasts";
import JoinForm from "../../JoinForm";
import MainButton from "../../MainButton";
import {
  configQuery,
  HttpError,
  removeForecast,
  saveForecast,
  usePlayer,
  type Player,
} from "../../player";
import PlayerCard from "../../PlayerCard";
import { getAllSquads } from "../../ranking";
import RankingPage, { type RankingViewProps } from "../../RankingPage";
import Tabs from "../../Tabs";
import { useTheme } from "../../ThemeContext";
import { getForecastsKey, useForecasts } from "../../useForecasts";

const MyForecasts = ({
  ranking,
  getTeam,
  myTeamId,
  player,
}: Pick<RankingViewProps, "ranking" | "getTeam" | "myTeamId"> & {
  player: Player;
}) => {
  const { card } = useTheme();
  const client = useQueryClient();
  const { uid } = ranking.tourney;
  const { data: forecasts, isError, refetch } = useForecasts(ranking);
  const { data: config } = useQuery(configQuery(ranking.tourney, player));
  const [onlyMine, setOnlyMine] = useState(false);
  const [failure, setFailure] = useState<{ matchId: number; text: string }>();

  if (!forecasts) {
    return (
      <View style={[styles.card, card]}>
        {isError ? (
          <>
            <Text>Vos pronostics ne sont pas disponibles.</Text>
            <MainButton label="Réessayer" onPress={refetch} />
          </>
        ) : (
          <ActivityIndicator accessibilityLabel="Chargement" />
        )}
      </View>
    );
  }

  const days = getOpenDays(ranking);
  const count = countToFill(days, forecasts);
  // the team of the player, else the one followed on this phone
  const teamId = config?.favoriteTeamId || myTeamId;
  const mine = days
    .map(([day, matches]): [string, Match[]] => [
      day,
      matches.filter((m) =>
        [m.positionIdA, m.positionIdB].some(
          (positionId) => !!teamId && getTeam(positionId).id == teamId,
        ),
      ),
    ])
    .filter(([, matches]) => matches.length > 0);
  const visibleDays = onlyMine && mine.length > 0 ? mine : days;
  const saved = new Map(forecasts.map((f) => [f.matchId, f]));
  const squads = getAllSquads(ranking.tourney);

  // without forecast: removed
  const update = async (
    matchId: number,
    request: Promise<void>,
    forecast?: Forecast,
  ) => {
    try {
      await request;
      setFailure(undefined);
      client.setQueryData<Forecast[]>(
        getForecastsKey(uid, player.id),
        (list = []) => [
          ...list.filter((f) => f.matchId != matchId),
          ...(forecast ? [forecast] : []),
        ],
      );
      return true;
    } catch (e) {
      setFailure({
        matchId,
        text:
          e instanceof HttpError && e.status == 409
            ? "Trop tard : le match a déjà commencé"
            : "Non enregistré, vérifiez la connexion et réessayez",
      });
      return false;
    }
  };
  const save = (forecast: Forecast) =>
    update(forecast.matchId, saveForecast(uid, forecast), forecast);
  const remove = (matchId: number) =>
    update(matchId, removeForecast(uid, matchId));

  const title =
    days.length == 0
      ? "Aucun match à deviner pour l'instant"
      : count
        ? `${plural(count, "match")} à remplir`
        : "Tous vos pronostics sont faits";
  return (
    <View style={[styles.card, card]}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {days.length > 0 && (
        <Text style={styles.info}>
          Tous les matchs comptent : plus vous en remplissez, plus vous pouvez
          gagner de points
        </Text>
      )}
      {mine.length > 0 && (
        <View style={styles.tabs}>
          <Tabs
            tabs={[
              { id: "all", label: "Tous les matchs" },
              { id: "mine", label: "Mon équipe", hasStar: true },
            ]}
            selected={onlyMine ? "mine" : "all"}
            onSelect={(id) => setOnlyMine(id == "mine")}
          />
        </View>
      )}
      {visibleDays.map(([day, matches]) => (
        <View key={day}>
          <Text accessibilityRole="header" style={styles.day}>
            {dayjs(day).format("dddd D MMMM")}
          </Text>
          {matches.map((match) => (
            <View key={match.id}>
              <ForecastRow
                match={match}
                squadName={squads.find((s) => s.id == match.squadId)?.name}
                teamA={getTeam(match.positionIdA)}
                teamB={getTeam(match.positionIdB)}
                saved={saved.get(match.id)}
                onSave={save}
                onRemove={remove}
              />
              {failure?.matchId == match.id && (
                <Text accessibilityLiveRegion="polite" style={styles.error}>
                  {failure.text}
                </Text>
              )}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
};

const ForecastView = ({ ranking, getTeam, myTeamId }: RankingViewProps) => {
  const player = usePlayer();
  const [tab, setTab] = useState<"mine" | "ranking">("mine");
  // once the tourney is over, only the ranking is left
  const hasMatch = canPlay(ranking);
  return (
    <>
      {hasMatch && (
        <Tabs
          tabs={[
            { id: "mine", label: "Mes pronostics" },
            { id: "ranking", label: "Classement" },
          ]}
          selected={tab}
          onSelect={setTab}
        />
      )}
      {!hasMatch || tab == "ranking" ? (
        <ForecastRankings ranking={ranking} myTeamId={myTeamId} />
      ) : player ? (
        <>
          <PlayerCard ranking={ranking} player={player} />
          <MyForecasts
            ranking={ranking}
            getTeam={getTeam}
            myTeamId={myTeamId}
            player={player}
          />
        </>
      ) : (
        <JoinForm ranking={ranking} myTeamId={myTeamId} />
      )}
    </>
  );
};

const ForecastScreen = () => {
  const { uid } = useLocalSearchParams<{ uid: string }>();
  return (
    <RankingPage uid={uid} title="Pronostics">
      {(props) => <ForecastView {...props} />}
    </RankingPage>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, gap: 8, padding: 12 },
  title: { fontSize: 18, fontWeight: "bold" },
  info: { color: "#4b5563" },
  // visible on the white card
  tabs: { borderColor: "#d1d5db", borderRadius: 28, borderWidth: 1 },
  day: {
    backgroundColor: "#f3f4f6",
    borderRadius: 8,
    fontWeight: "600",
    marginTop: 4,
    padding: 10,
    textTransform: "capitalize",
  },
  error: { color: "#b91c1c", fontWeight: "600", paddingBottom: 12 },
});

export default ForecastScreen;
