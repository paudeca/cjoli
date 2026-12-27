import { Button } from "@heroui/react";
import CJoliSection from "../components/CJoliSection";
import Collapsible from "../components/Collapsible";
import CJoliCard, { CJoliTitle } from "../components/CJoliCard";
import { useApi } from "../hooks/useApi";
import { useMutation, useQuery } from "@tanstack/react-query";
import Loading from "../components/Loading";
import { useCJoli } from "../hooks/useCJoli";
import Select from "react-select";
import { useState } from "react";
import { User } from "../models";
import { useToast } from "../hooks/useToast";
import ConfirmationModal from "../modals/ConfirmationModal";
import { useModal } from "../hooks/useModal";

const AdminPage = () => {
  const { listUsers } = useApi();
  const { tourneys } = useCJoli();
  const { isLoading, data: users } = useQuery(listUsers());
  const [datas, setDatas] = useState<Record<number, number[]>>({});
  const { saveUserAdminConfig, removeUser } = useApi();
  const { showToast } = useToast();
  const { setShowWithData: showConfirmDeleteUser } =
    useModal<User>("confirmDeleteUser");
  const { mutateAsync: doRemoveUser } = useMutation(removeUser());

  const { mutate: saveAdmins } = useMutation(
    saveUserAdminConfig({
      onSuccess: () => {
        showToast("success", "User config saved");
      },
    }),
  );

  const options = tourneys?.map((t) => ({ label: t.name, value: t.id }));

  return (
    <Loading ready={!isLoading}>
      <CJoliSection>
        <CJoliCard className="flex flex-col gap-2 p-3 md:p-4">
          <CJoliTitle>Users</CJoliTitle>
          {users?.map((u) => {
            const admins =
              datas[u.id] ??
              u.configs?.filter((c) => c.isAdmin).map((c) => c.tourneyId) ??
              [];
            return (
              <Collapsible key={u.id} title={u.login}>
                <div>
                  <div className="mb-1 font-medium">Admin in Tourneys</div>
                  <Select
                    isMulti
                    aria-label="Admin in Tourneys"
                    options={options}
                    value={options?.filter((o) => admins.includes(o.value))}
                    onChange={(val) =>
                      setDatas({ ...datas, [u.id]: val.map((v) => v.value) })
                    }
                    // the card hides what overflows
                    menuPosition="fixed"
                  />
                </div>
                <div className="flex justify-between">
                  <Button onPress={() => saveAdmins({ user: u, admins })}>
                    Save
                  </Button>
                  <Button
                    variant="danger"
                    onPress={() => showConfirmDeleteUser(true, u)}
                  >
                    Delete User
                  </Button>
                </div>
              </Collapsible>
            );
          })}
        </CJoliCard>
        <ConfirmationModal<User>
          id="confirmDeleteUser"
          title="Delete User"
          onConfirm={doRemoveUser}
          message={(user) =>
            `Are you sure you want to remove this user '${user.login}' ?`
          }
        />
      </CJoliSection>
    </Loading>
  );
};

export default AdminPage;
