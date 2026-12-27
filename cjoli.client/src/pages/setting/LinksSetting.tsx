import { Button } from "@heroui/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import ButtonLoading from "../../components/ButtonLoading";
import CJoliCard, { CJoliTitle } from "../../components/CJoliCard";
import { useModal } from "../../hooks/useModal";
import { useSetting } from "../../hooks/useSetting";
import { useToast } from "../../hooks/useToast";
import useUid, { usePath } from "../../hooks/useUid";
import ConfirmationModal from "../../modals/ConfirmationModal";
import { ShareLink } from "../../models";
import * as shareService from "../../services/shareService";
import { createLinkUrl } from "../../services/shareLinks";
import { DeleteButton } from "./SettingFields";

interface LinkRowProps {
  name: string;
  path: string;
  link?: ShareLink;
  onCreate: () => Promise<void>;
  onRemove: (link: ShareLink) => void;
}

const LinkRow = ({ name, path, link, onCreate, onRemove }: LinkRowProps) => {
  const { showToast } = useToast();
  const url = link && createLinkUrl(path, link.token);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url!);
      showToast("success", "Link copied");
    } catch {
      showToast("danger", "Not copied: select the link and copy it");
    }
  };
  return (
    <li className="flex flex-wrap items-center justify-end gap-2 py-2">
      <span className="min-w-0 flex-[1_0_12rem] break-words">{name}</span>
      {link ? (
        <>
          <input
            readOnly
            aria-label={`Link ${name}`}
            className="cj-select min-w-0 flex-[2_1_12rem]"
            value={url}
            onFocus={(e) => e.target.select()}
          />
          <Button variant="outline" onPress={copy}>
            Copy
          </Button>
          <DeleteButton
            label={`Remove link ${name}`}
            testId="deleteLink"
            onPress={() => onRemove(link)}
          />
        </>
      ) : (
        <ButtonLoading onClick={onCreate} label={`Create link ${name}`}>
          Create link
        </ButtonLoading>
      )}
    </li>
  );
};

const LinksSetting = () => {
  const { tourney } = useSetting();
  const uid = useUid();
  const path = usePath();
  const { showToast } = useToast();
  const client = useQueryClient();
  const { setShowWithData: confirmRemove } =
    useModal<ShareLink>("confirmDeleteLink");
  const queryKey = ["getLinks", uid];
  const { data: links } = useQuery({
    queryKey,
    queryFn: () => shareService.getShareLinks(uid),
    enabled: !tourney.tournify,
  });

  const call = async (action: Promise<ShareLink[]>) => {
    try {
      client.setQueryData(queryKey, await action);
      return true;
    } catch {
      showToast("danger", "Not saved");
      return false;
    }
  };
  const rows = [
    { teamId: undefined, name: "Scoring table (all the matches)", path },
    ...tourney.teams.map(({ id, name }) => ({
      teamId: id,
      name,
      path: `${path}team/${id}`,
    })),
  ];

  return (
    <CJoliCard className="flex flex-col gap-3 p-3 md:p-4">
      <CJoliTitle>Links to fill in the scores</CJoliTitle>
      {tourney.tournify ? (
        <p>Not available: the scores come from Tournify.</p>
      ) : (
        <>
          <p className="text-sm text-gray-600">
            Anyone with a link can use it, without account, until the last day
            of the tourney. Remove a link to stop it.
          </p>
          {links && (
            <ul className="divide-y divide-separator">
              {rows.map(({ teamId, ...row }) => (
                <LinkRow
                  key={teamId ?? 0}
                  {...row}
                  link={links.find((l) => (l.teamId ?? undefined) == teamId)}
                  onCreate={async () => {
                    await call(shareService.createShareLink(uid, teamId));
                  }}
                  onRemove={(link) => confirmRemove(true, link)}
                />
              ))}
            </ul>
          )}
        </>
      )}
      <ConfirmationModal<ShareLink>
        id="confirmDeleteLink"
        title="Remove Link"
        message={() =>
          "Are you sure you want to remove this link? It will stop working at once."
        }
        onConfirm={(link) => call(shareService.removeShareLink(uid, link.id))}
      />
    </CJoliCard>
  );
};

export default LinksSetting;
