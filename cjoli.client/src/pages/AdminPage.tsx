import { Button, Chip } from "@heroui/react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import Select from "react-select";
import CJoliCard, { CJoliTitle } from "../components/CJoliCard";
import CJoliSection from "../components/CJoliSection";
import Collapsible from "../components/Collapsible";
import Loading from "../components/Loading";
import { useApi } from "../hooks/useApi";
import { useCJoli } from "../hooks/useCJoli";
import { useModal } from "../hooks/useModal";
import { useToast } from "../hooks/useToast";
import ConfirmationModal from "../modals/ConfirmationModal";
import { User } from "../models";
import * as settingService from "../services/settingService";

const getAdmins = (user: User) =>
  user.configs?.filter((c) => c.isAdmin).map((c) => c.tourneyId) ?? [];

// a player who lost the code, or an account which lost its password:
// the forecasts and the points are kept
const NewCode = ({ user }: { user: User }) => {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const modalId = `newCode${user.id}`;
  const { setShowWithData } = useModal<User>(modalId);
  const isPlayer = user.role == "PLAYER";
  const title = isPlayer
    ? t("admin.newCode", "New code")
    : t("admin.newPassword", "Temporary password");
  const help = isPlayer
    ? t("admin.newCodeHelp", "The old code will not work any more")
    : t(
        "admin.newPasswordHelp",
        "The old password will not work any more. To change after the login, in the menu",
      );
  const { mutateAsync, data } = useMutation({
    mutationFn: () => settingService.renewCode(user.id),
    onError: () =>
      showToast(
        "danger",
        t("matchSheet.error", "Not saved, check the connection and try again"),
      ),
  });
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="outline" onPress={() => setShowWithData(true, user)}>
        {title}
      </Button>
      <ConfirmationModal<User>
        id={modalId}
        title={`${title}: ${user.login}`}
        message={() => help}
        onConfirm={() =>
          mutateAsync().then(
            () => true,
            () => false,
          )
        }
      />
      {data && (
        <span role="status">
          <b className="text-lg tracking-widest">{data}</b>
          <span className="block text-sm text-gray-600">{help}</span>
        </span>
      )}
    </div>
  );
};

const AdminPage = () => {
  const { listUsers, saveUserAdminConfig, removeUser } = useApi();
  const { tourneys } = useCJoli();
  const { isLoading, data: users = [], refetch } = useQuery(listUsers());
  const [datas, setDatas] = useState<Record<number, number[]>>({});
  const [search, setSearch] = useState("");
  const { showToast } = useToast();
  const { t } = useTranslation();
  const { setShowWithData: showConfirmDeleteUser } =
    useModal<User>("confirmDeleteUser");
  const { mutateAsync: doRemoveUser } = useMutation(removeUser());

  const { mutate: saveAdmins } = useMutation(
    saveUserAdminConfig({
      onSuccess: () => {
        showToast("success", t("admin.saved", "User updated"));
        refetch();
      },
    }),
  );

  const options = tourneys?.map((t) => ({ label: t.name, value: t.id })) ?? [];
  const getNames = (ids: number[]) =>
    options.filter((o) => ids.includes(o.value)).map((o) => o.label);
  const found = users
    .filter((u) => u.login.toLowerCase().includes(search.trim().toLowerCase()))
    // the administrators first
    .sort(
      (a, b) =>
        Number(getAdmins(b).length > 0) - Number(getAdmins(a).length > 0) ||
        a.login.localeCompare(b.login),
    );
  const label = t("admin.tourneys", "Administrator of the tourneys");

  return (
    <Loading ready={!isLoading}>
      <CJoliSection>
        <CJoliCard className="flex flex-col gap-2 p-3 md:p-4">
          <CJoliTitle>
            {t("admin.users", "Users")} ({users.length})
          </CJoliTitle>
          <input
            type="search"
            className="cj-select mb-2"
            aria-label={t("admin.search", "Search a user")}
            placeholder={t("admin.search", "Search a user")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {found.length == 0 && <p>{t("admin.none", "No user")}</p>}
          {found.map((u) => {
            const admins = datas[u.id] ?? getAdmins(u);
            return (
              <Collapsible
                key={u.id}
                title={
                  <span className="flex flex-wrap items-center gap-1">
                    <span className="mr-1 min-w-0 break-words">{u.login}</span>
                    {getNames(getAdmins(u)).map((name) => (
                      <Chip key={name} size="sm">
                        {name}
                      </Chip>
                    ))}
                  </span>
                }
              >
                <div>
                  <div className="mb-1 font-medium">{label}</div>
                  <Select
                    isMulti
                    aria-label={label}
                    placeholder=""
                    options={options}
                    value={options.filter((o) => admins.includes(o.value))}
                    onChange={(val) =>
                      setDatas({
                        ...datas,
                        [u.id]: [
                          // the list of the tourneys can be filtered
                          ...admins.filter(
                            (id) => !options.some((o) => o.value == id),
                          ),
                          ...val.map((v) => v.value),
                        ],
                      })
                    }
                    // the card hides what overflows
                    menuPosition="fixed"
                  />
                </div>
                <NewCode user={u} />
                <div className="flex justify-between">
                  <Button onPress={() => saveAdmins({ user: u, admins })}>
                    {t("button.save", "Save")}
                  </Button>
                  <Button
                    variant="danger"
                    onPress={() => showConfirmDeleteUser(true, u)}
                  >
                    {t("admin.delete", "Delete the user")}
                  </Button>
                </div>
              </Collapsible>
            );
          })}
        </CJoliCard>
        <ConfirmationModal<User>
          id="confirmDeleteUser"
          title={t("admin.delete", "Delete the user")}
          onConfirm={async (user) => {
            await doRemoveUser(user);
            await refetch();
            return true;
          }}
          message={(user) =>
            t("admin.confirmDelete", {
              login: user.login,
              defaultValue: 'Delete "{{login}}" for good?',
            })
          }
        />
      </CJoliSection>
    </Loading>
  );
};

export default AdminPage;
