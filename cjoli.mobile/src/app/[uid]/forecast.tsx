import { useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import type { Forecast } from "../../../../cjoli.client/src/models/Forecast";
import ForecastRankings from "../../ForecastRankings";
import ForecastRow from "../../ForecastRow";
import { canPlay, countToFill, getOpenDays, plural } from "../../forecasts";
import JoinForm from "../../JoinForm";
import MainButton from "../../MainButton";
import { HttpError, saveForecast, usePlayer, type Player } from "../../player";
import PlayerCard from "../../PlayerCard";
import { getAllSquads } from "../../ranking";
import RankingPage, { type RankingViewProps } from "../../RankingPage";
import Tabs from "../../Tabs";
import { useTheme } from "../../ThemeContext";
import { getForecastsKey, useForecasts } from "../../useForecasts";

const MyForecasts = ({
  ranking,
  getTeam,
  player,
}: Pick<RankingViewProps, "ranking" | "getTeam"> & { player: Player }) => {
  const { card } = useTheme();
  const client = useQueryClient();
  const { uid } = ranking.tourney;
  const { data: forecasts, isError, refetch } = useForecasts(ranking);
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
  const saved = new Map(forecasts.map((f) => [f.matchId, f]));
  const squads = getAllSquads(ranking.tourney);

  const save = async (forecast: Forecast) => {
    try {
      await saveForecast(uid, forecast);
      setFailure(undefined);
      client.setQueryData<Forecast[]>(
        getForecastsKey(uid, player.id),
        (list = []) => [
          ...list.filter((f) => f.matchId != forecast.matchId),
          forecast,
        ],
      );
    } catch (e) {
      setFailure({
        matchId: forecast.matchId,
        text:
          e instanceof HttpError && e.status == 409
            ? "Trop tard : le match a déjà commencé"
            : "Non enregistré, vérifiez la connexion et réessayez",
      });
    }
  };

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
      {days.map(([day, matches]) => (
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
          <MyForecasts ranking={ranking} getTeam={getTeam} player={player} />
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
