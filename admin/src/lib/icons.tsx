import {
  IconAward,
  IconBuilding,
  IconBuildingFactory,
  IconBuildingFactory2,
  IconFile,
  IconFlag,
  IconHeartHandshake,
  IconHome,
  IconMail,
  IconMapPin,
  IconRocket,
  IconScale,
  IconSettings,
  IconTag,
  IconUsers,
  type Icon,
} from "@tabler/icons-react";

const ICONS: Record<string, Icon> = {
  award: IconAward,
  building: IconBuilding,
  "building-factory": IconBuildingFactory,
  "building-factory-2": IconBuildingFactory2,
  flag: IconFlag,
  "heart-handshake": IconHeartHandshake,
  home: IconHome,
  mail: IconMail,
  "map-pin": IconMapPin,
  rocket: IconRocket,
  scale: IconScale,
  settings: IconSettings,
  tag: IconTag,
  users: IconUsers,
};

export function typeIcon(name: string | undefined): Icon {
  return (name && ICONS[name]) || IconFile;
}
