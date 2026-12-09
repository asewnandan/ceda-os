import type { ReactNode } from "react";
import { HomeLayout } from "fumadocs-ui/layouts/home";
import { getPressContext } from "fumapress";

export default async function Layout({ children }: { children: ReactNode }) {
  const layoutProps = await getPressContext().getLayoutProps({ lang: undefined });
  const { nav, links, githubUrl, i18n, themeSwitch, searchToggle } = layoutProps;

  const title = <span className="font-mono text-sm font-semibold uppercase tracking-[0.14em]">CEDA OS</span>;

  return (
    <HomeLayout {...{ nav: { ...nav, title }, links, githubUrl, i18n, themeSwitch, searchToggle }}>
      {children}
    </HomeLayout>
  );
}
