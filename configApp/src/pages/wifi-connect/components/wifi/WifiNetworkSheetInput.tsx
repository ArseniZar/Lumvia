import { type WifiNetwork } from "@/types";
import { isValidSsid, isValidPassword } from "@/utils";
import { CheckIcon, XIcon } from "@phosphor-icons/react";
import {
  Link,
  List,
  ListInput,
  ListItem,
  Sheet,
  Toggle,
  Toolbar,
  ToolbarPane,
} from "konsta/react";
import { useEffect, useState } from "preact/hooks";

export interface WifiNetworkSheetInputProps {
  network: WifiNetwork | null;
  isOpened: boolean;
  onConnect: (network: WifiNetwork) => void;
  onCancel: () => void;
}

export const WifiNetworkSheetInput = ({
  network,
  isOpened,
  onConnect,
  onCancel,
}: WifiNetworkSheetInputProps) => {
  const inputMode: "input_password" | "custom_network" = network
    ? "input_password"
    : "custom_network";

  const [formData, setFormData] = useState({
    ssid: network?.ssid ?? "",
    password: network?.password ?? "",
  });

  const [isPasswordDisabled, setIsPasswordDisabled] = useState(false);

  useEffect(() => {
    if (isOpened) {
      setFormData({
        ssid: network?.ssid ?? "",
        password: network?.password ?? "",
      });
      setIsPasswordDisabled(false);
    }
  }, [isOpened, network]);

  const isSsidValid = inputMode === "custom_network" ? isValidSsid(formData.ssid) : true;
  const isPasswordValid = isPasswordDisabled ? true: isValidPassword(formData.password);
  const isFormValid = isSsidValid && isPasswordValid;

  const handleFieldChange = (field: "ssid" | "password", value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleConnectClick = () => {
    if (!isFormValid) return;

    const updatedNetwork: WifiNetwork = {
      ...(network ?? {}),
      ssid: formData.ssid,
      password: formData.password,
    };

    onConnect(updatedNetwork);
  };

  return (
    <Sheet
      backdrop
      opened={isOpened}
      className="h-[calc(100%-2rem)]"
      colors={{
        bgIos: "bg-ios-light-surface dark:bg-[#1C1C1D]",
      }}
      onBackdropClick={onCancel}
    >
      {inputMode === "input_password" && (
        <p className="w-full p-2 pb-0 text-center text-xs font-medium text-black dark:text-white">
          {formData.ssid}
        </p>
      )}

      <Toolbar
        top
        className="w-full [&>div]:w-full [&>div]:justify-between ios:pt-4"
      >
        <ToolbarPane>
          {/* <Link onClick={onCancel} className="text-primary cursor-pointer">
            Cancel
          </Link> */}
          <Link
            onClick={onCancel}
            iconOnly
            className="text-primary cursor-pointer"
          >
            <XIcon size={28} weight="bold" />
          </Link>
        </ToolbarPane>

        <div className="flex h-full flex-col items-center justify-center">
          <p className="text-lg font-bold text-black dark:text-white">
            {inputMode === "input_password"
              ? "Enter Password"
              : "Other Network"}
          </p>
        </div>

        <ToolbarPane>
          {/* <Link
            onClick={handleConnectClick}
            className={
              isFormValid
                ? "text-primary cursor-pointer"
                : "pointer-events-none text-black/20 dark:text-white/20"
            }
          >
            Connect
          </Link> */}
          <Link
            onClick={handleConnectClick}
            iconOnly
            className={
              isFormValid
                ? "text-primary cursor-pointer"
                : "pointer-events-none text-black/20 dark:text-white/20"
            }
          >
            <CheckIcon size={28} weight="bold"/>
          </Link>
        </ToolbarPane>
      </Toolbar>

      {inputMode === "custom_network" && (
        <List strong inset>
          <ListInput
            type="text"
            placeholder="Network Name"
            value={formData.ssid}
            onChange={(e) => handleFieldChange("ssid", e.currentTarget.value)}
            media={
              <p className="text-[17px] text-black dark:text-white">Name</p>
            }
            colors={{
              bgIos: "dark:bg-[#292929]",
            }}
          />
        </List>
      )}

      <List strong inset>
        {inputMode === "custom_network" && (
          <ListItem
            title="Without password"
            className="dark:bg-[#292929]"
            after={
              <Toggle
                checked={isPasswordDisabled}
                onChange={() => {
                  const nextState = !isPasswordDisabled;
                  setIsPasswordDisabled(nextState);
                  if (nextState) handleFieldChange("password", "");
                }}
              />
            }
          />
        )}

        {(inputMode === "input_password" ||
          (inputMode === "custom_network" && !isPasswordDisabled)) && (
          <ListInput
            type="password"
            placeholder="Network Password"
            value={formData.password ?? ""}
            onChange={(e) =>
              handleFieldChange("password", e.currentTarget.value)
            }
            media={
              <p className="text-[17px] font-normal text-black dark:text-white">
                Password
              </p>
            }
            colors={{
              bgIos: "dark:bg-[#292929]",
            }}
          />
        )}
      </List>
    </Sheet>
  );
};
