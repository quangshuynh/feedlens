import { ExternalLink, Menu as MenuIcon } from 'lucide-react';
import { useRef, type ReactNode } from 'react';
import { LINKS } from '@/app/links';
import { hrefTo, navigate, useRoute, type Route } from '@/app/router';
import { Logo } from '@/brand/Logo';
import { IconButton } from '@/ui/Button';
import { cx } from '@/ui/cx';
import { Menu, MenuItem, MenuSeparator } from '@/ui/Menu';
import { ThemeMenu } from '../workspace/ThemeMenu';
import s from './SiteFrame.module.css';

const PAGES: readonly { route: Route; label: string }[] = [
  { route: { page: 'projects' }, label: 'Projects' },
  { route: { page: 'guide' }, label: 'Guide' },
  { route: { page: 'about' }, label: 'About' },
  { route: { page: 'privacy' }, label: 'Privacy' },
];

const openInNewTab = (address: string) => window.open(address, '_blank', 'noopener');

function PageMenu() {
  return (
    <Menu
      align="end"
      trigger={<IconButton label="Menu" className={s.menu} icon={<MenuIcon size={18} />} />}
    >
      {PAGES.map(({ route, label }) => (
        <MenuItem key={label} onSelect={() => navigate(route)}>
          {label}
        </MenuItem>
      ))}
      <MenuSeparator />
      <MenuItem icon={<ExternalLink size={16} />} onSelect={() => openInNewTab(LINKS.source)}>
        Source code
      </MenuItem>
    </Menu>
  );
}

function TopBar() {
  const route = useRoute();
  return (
    <header className={s.bar}>
      <a className={s.logo} href={hrefTo({ page: 'home' })} aria-label="FeedLens home">
        <Logo height={26} />
      </a>
      <nav className={s.nav} aria-label="Main">
        {PAGES.map(({ route: target, label }) => (
          <a
            key={label}
            className={cx(s.link, route.page === target.page && s.current)}
            href={hrefTo(target)}
            aria-current={route.page === target.page ? 'page' : undefined}
          >
            {label}
          </a>
        ))}
        <a className={s.link} href={LINKS.source}>
          Source code
        </a>
      </nav>
      <ThemeMenu side="bottom" />
      <PageMenu />
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className={s.footer}>
      <nav aria-label="More">
        <a href={hrefTo({ page: 'guide' })}>Guide</a>
        <a href={hrefTo({ page: 'about' })}>About</a>
        <a href={hrefTo({ page: 'privacy' })}>Privacy</a>
        <a href={LINKS.source}>Source code</a>
        <a href={LINKS.reportProblem}>Report a problem</a>
        <a href={LINKS.suggestFeature}>Suggest a feature</a>
      </nav>
      <p>
        FeedLens is an independent creator tool. It is not affiliated with or endorsed by YouTube or
        Google.
      </p>
      <p>Version {__APP_VERSION__}, free and open source under the MIT license.</p>
    </footer>
  );
}

/** The bar and footer around every page outside the workspace. */
export function SiteFrame({ children }: { children: ReactNode }) {
  const main = useRef<HTMLElement>(null);
  return (
    <div className={s.site}>
      <button type="button" className={s.skip} onClick={() => main.current?.focus()}>
        Skip to content
      </button>
      <TopBar />
      <main ref={main} className={s.main} tabIndex={-1}>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
