import { Component, HostListener, computed, effect, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';

import { I18nService } from '../core/i18n.service';
import { Role } from '../core/models';
import { SessionService } from '../core/session.service';
import { ThemeService } from '../core/theme.service';
import { IconComponent } from '../shared/icon';
import { TranslatePipe } from '../shared/pipes';

interface NavItem {
  path: string;
  labelKey: string;
  icon: string;
  roles?: Role[];
}

interface NavSection {
  labelKey: string;
  items: NavItem[];
}

const TENANT_ROLES: Role[] = ['TENANT_ADMIN', 'ACCOUNTANT', 'AGENT', 'VIEWER'];

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent, TranslatePipe],
  templateUrl: './shell.html',
})
export class Shell {
  protected readonly session = inject(SessionService);
  protected readonly i18n = inject(I18nService);
  protected readonly theme = inject(ThemeService);
  private readonly router = inject(Router);

  protected readonly menuOpen = signal(false);
  protected readonly userMenuOpen = signal(false);
  protected readonly currentUrl = signal(this.router.url);

  protected readonly nav: NavSection[] = [
    {
      labelKey: 'nav.workspace',
      items: [{ path: '/dashboard', labelKey: 'nav.dashboard', icon: 'dashboard', roles: TENANT_ROLES }],
    },
    {
      labelKey: 'nav.operations',
      items: [
        { path: '/consumers', labelKey: 'nav.consumers', icon: 'users', roles: TENANT_ROLES },
        { path: '/meters', labelKey: 'nav.meters', icon: 'gauge', roles: TENANT_ROLES },
        { path: '/readings', labelKey: 'nav.readings', icon: 'clipboard', roles: TENANT_ROLES },
      ],
    },
    {
      labelKey: 'nav.finance',
      items: [
        { path: '/invoices', labelKey: 'nav.invoices', icon: 'invoice', roles: TENANT_ROLES },
        { path: '/payments', labelKey: 'nav.payments', icon: 'wallet', roles: TENANT_ROLES },
        { path: '/reports', labelKey: 'nav.reports', icon: 'chart', roles: TENANT_ROLES },
      ],
    },
    {
      labelKey: 'nav.administration',
      items: [
        {
          path: '/settings',
          labelKey: 'nav.settings',
          icon: 'sliders',
          roles: ['TENANT_ADMIN'],
        },
        {
          path: '/users',
          labelKey: 'nav.users',
          icon: 'user',
          roles: ['TENANT_ADMIN'],
        },
        { path: '/tenants', labelKey: 'nav.tenants', icon: 'building', roles: ['SUPER_ADMIN'] },
      ],
    },
  ];

  protected readonly sections = computed(() =>
    this.nav
      .map((section) => ({
        labelKey: section.labelKey,
        items: section.items.filter(
          (item) => !item.roles || item.roles.includes(this.session.role()),
        ),
      }))
      .filter((section) => section.items.length > 0),
  );

  protected readonly pageTitle = computed(() => {
    const url = this.currentUrl();
    const map: { prefix: string; key: string }[] = [
      { prefix: '/dashboard', key: 'nav.dashboard' },
      { prefix: '/consumers', key: 'nav.consumers' },
      { prefix: '/meters', key: 'nav.meters' },
      { prefix: '/readings', key: 'nav.readings' },
      { prefix: '/invoices', key: 'nav.invoices' },
      { prefix: '/payments', key: 'nav.payments' },
      { prefix: '/reports', key: 'nav.reports' },
      { prefix: '/settings', key: 'nav.settings' },
      { prefix: '/users', key: 'nav.users' },
      { prefix: '/tenants', key: 'nav.tenants' },
      { prefix: '/profile', key: 'common.profile' },
    ];
    return map.find((entry) => url.startsWith(entry.prefix))?.key ?? 'nav.dashboard';
  });

  protected readonly initials = computed(() => {
    const name = this.session.displayName().trim();
    if (!name) {
      return '?';
    }
    const parts = name.split(/\s+/).filter(Boolean);
    const first = parts[0]?.[0] ?? '';
    const second = parts.length > 1 ? parts[parts.length - 1][0] : '';
    return (first + second).toUpperCase();
  });

  constructor() {
    effect(() => {
      document.documentElement.dataset['density'] = this.session.preferences().density ?? 'comfortable';
    });
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.currentUrl.set(event.urlAfterRedirects);
        this.menuOpen.set(false);
        this.userMenuOpen.set(false);
        if (
          this.session.role() === 'SUPER_ADMIN' &&
          !event.urlAfterRedirects.startsWith('/tenants') &&
          !event.urlAfterRedirects.startsWith('/profile')
        ) {
          void this.router.navigateByUrl('/tenants');
        }
      });
  }

  protected closeMenus(): void {
    this.menuOpen.set(false);
    this.userMenuOpen.set(false);
  }

  protected logout(): void {
    this.closeMenus();
    this.session.logout();
  }

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (target && !target.closest('.user-menu')) {
      this.userMenuOpen.set(false);
    }
  }
}
