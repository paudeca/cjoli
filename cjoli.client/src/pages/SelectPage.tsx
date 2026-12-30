import { Button } from "@heroui/react";
import CJoliCard, { CJoliTitle } from "../components/CJoliCard";
import CJoliSection from "../components/CJoliSection";
import { useCJoli } from "../hooks/useCJoli";
import { PlusLg } from "react-bootstrap-icons";
import { useEffect, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import CJoliTabs from "../components/CJoliTabs";
import { TourneyCard, TourneyLine } from "./select/TourneyLink";
import { getCategories, groupTourneys } from "./select/tourneys";
import { useUser } from "../hooks/useUser";
import AddTourneyModal from "./select/AddTourneyModal";
import { useModal } from "../hooks/useModal";
import * as cjoliService from "../services/cjoliService";
import { useServer } from "../hooks/useServer";

const SelectPage = () => {
  const { tourneys, loadTeams } = useCJoli("welcome");
  const { t } = useTranslation();
  const { isRootAdmin } = useUser();
  const [selected, setSelected] = useState("");
  const { sendMessage } = useServer();
  const { setShow: showAddTourney } = useModal("addTourney");

  useEffect(() => {
    const call = async () => {
      const teams = await cjoliService.getTeams();
      teams.sort((a, b) => {
        if (a.id == 6) return -1;
        return a.name < b.name ? -1 : 1;
      });
      loadTeams(teams);
    };
    call();
  }, []);

  useEffect(() => {
    sendMessage({ type: "selectTourney", uid: "default" });
  }, [sendMessage]);

  const categories = getCategories(tourneys ?? []);
  // all, also when the category is no longer in the list
  const category = categories.includes(selected) ? selected : "";
  const { live, coming, seasons } = groupTourneys(
    (tourneys ?? []).filter((t) => !category || t.category == category),
  );

  return (
    <CJoliSection>
      {isRootAdmin && (
        <Button
          variant="outline"
          className="mb-3 bg-white"
          onPress={() => showAddTourney(true)}
        >
          <PlusLg />
          <Trans i18nKey="button.newTourney">New Tourney</Trans>
        </Button>
      )}
      {categories.length > 1 && (
        <CJoliTabs
          tabs={[
            { id: "", label: t("select.all", "All") },
            ...categories.map((c) => ({ id: c, label: c })),
          ]}
          active={category}
          onSelect={setSelected}
        />
      )}
      <CJoliCard className="flex flex-col gap-6 p-3 md:p-4">
        {live.length > 0 && (
          <div className="grid gap-3 md:grid-cols-2">
            {live.map((tourney) => (
              <TourneyCard key={tourney.id} tourney={tourney} isLive />
            ))}
          </div>
        )}
        {coming.length > 0 && (
          <div>
            <CJoliTitle className="mb-3">
              {t("select.coming", "Coming")}
            </CJoliTitle>
            <div className="grid gap-3 md:grid-cols-2">
              {coming.map((tourney) => (
                <TourneyCard key={tourney.id} tourney={tourney} />
              ))}
            </div>
          </div>
        )}
        {seasons.map(({ season, tourneys }) => (
          <div key={season}>
            <CJoliTitle>
              {season
                ? t("select.season", {
                    season,
                    defaultValue: "Season {{season}}",
                  })
                : t("select.noSeason", "Other tourneys")}
            </CJoliTitle>
            <div className="divide-y divide-separator">
              {tourneys.map((tourney) => (
                <TourneyLine key={tourney.id} tourney={tourney} />
              ))}
            </div>
          </div>
        ))}
        {tourneys?.length == 0 && t("select.none", "No tourney")}
      </CJoliCard>
      <AddTourneyModal categories={categories} />
    </CJoliSection>
  );
};

export default SelectPage;
