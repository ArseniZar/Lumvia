import { useWifi } from "@/contexts";
import { Link, Navbar, NavbarBackLink, Page } from "konsta/react";

interface WifiInfoPageProps {
  id?: string;
}

export const WifiInfoPage = ({ id }: WifiInfoPageProps) => {
  const { getNetworkById } = useWifi();
  const network = getNetworkById(id);

  if (!network) {
    return (
      <Page>
        <Navbar
          title="Network Not Found"
          left={<NavbarBackLink href="/wifi-connect" text="Back" />}
        />
      </Page>
    );
  }

  return (
    <Page>
      <Navbar
        title={network.ssid}
        left={<NavbarBackLink href="/wifi-connect" text="Back" />}
      />
    </Page>
  );
};
