// The look choice, kept quiet in the footer: the header carries only the light/dark switch. An island, as it needs script.
import { ThemePicker } from "@/components/ouro/theme-picker/theme-picker";
import { presets } from "@/site";

export function FooterTheme() {
  return <ThemePicker presets={presets} defaultPreset="ouroboros" size="md" />;
}
