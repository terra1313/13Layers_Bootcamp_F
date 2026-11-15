import { Routes } from '@angular/router';

import { authGuard, guestGuard, roleGuard } from './core/guards';

export const routes: Routes = [
  {
    path: 'login',
    title: 'AquaFacture — Connexion',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/login/login').then((m) => m.LoginPage),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell').then((m) => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'AquaFacture — Tableau de bord',
        loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.DashboardPage),
      },
      {
        path: 'consumers',
        title: 'AquaFacture — Clients',
        loadComponent: () => import('./features/consumers/consumers-list').then((m) => m.ConsumersListPage),
      },
      {
        path: 'consumers/new',
        title: 'AquaFacture — Nouveau client',
        loadComponent: () => import('./features/consumers/consumer-form').then((m) => m.ConsumerFormPage),
      },
      {
        path: 'consumers/:id',
        title: 'AquaFacture — Fiche client',
        loadComponent: () => import('./features/consumers/consumer-detail').then((m) => m.ConsumerDetailPage),
      },
      {
        path: 'consumers/:id/edit',
        title: 'AquaFacture — Modifier le client',
        loadComponent: () => import('./features/consumers/consumer-form').then((m) => m.ConsumerFormPage),
      },
      {
        path: 'meters',
        title: 'AquaFacture — Compteurs',
        loadComponent: () => import('./features/meters/meters').then((m) => m.MetersPage),
      },
      {
        path: 'readings',
        title: 'AquaFacture — Relevés',
        loadComponent: () => import('./features/readings/readings').then((m) => m.ReadingsPage),
      },
      {
        path: 'invoices',
        title: 'AquaFacture — Factures',
        loadComponent: () => import('./features/invoices/invoices-list').then((m) => m.InvoicesListPage),
      },
      {
        path: 'invoices/new',
        title: 'AquaFacture — Nouvelle facture',
        loadComponent: () => import('./features/invoices/invoice-form').then((m) => m.InvoiceFormPage),
      },
      {
        path: 'invoices/:id',
        title: 'AquaFacture — Facture',
        loadComponent: () => import('./features/invoices/invoice-detail').then((m) => m.InvoiceDetailPage),
      },
      {
        path: 'invoices/:id/edit',
        title: 'AquaFacture — Modifier la facture',
        loadComponent: () => import('./features/invoices/invoice-form').then((m) => m.InvoiceFormPage),
      },
      {
        path: 'payments',
        title: 'AquaFacture — Encaissements',
        loadComponent: () => import('./features/payments/payments').then((m) => m.PaymentsPage),
      },
      {
        path: 'reports',
        title: 'AquaFacture — Rapports',
        loadComponent: () => import('./features/reports/reports').then((m) => m.ReportsPage),
      },
      {
        path: 'settings',
        title: 'AquaFacture — Paramètres',
        canActivate: [roleGuard(['SUPER_ADMIN', 'TENANT_ADMIN'])],
        loadComponent: () => import('./features/settings/settings').then((m) => m.SettingsPage),
      },
      {
        path: 'users',
        title: 'AquaFacture — Utilisateurs',
        canActivate: [roleGuard(['SUPER_ADMIN', 'TENANT_ADMIN'])],
        loadComponent: () => import('./features/users/users').then((m) => m.UsersPage),
      },
      {
        path: 'tenants',
        title: 'AquaFacture — Organisations',
        canActivate: [roleGuard(['SUPER_ADMIN'])],
        loadComponent: () => import('./features/tenants/tenants').then((m) => m.TenantsPage),
      },
      {
        path: 'profile',
        title: 'AquaFacture — Mon profil',
        loadComponent: () => import('./features/profile/profile').then((m) => m.ProfilePage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
