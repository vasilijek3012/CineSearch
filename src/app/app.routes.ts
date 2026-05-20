import { Routes } from '@angular/router';
import { authGuard } from './auth/auth.guard';

export const routes: Routes = [
  {
    path: 'auth/sign-in',
    loadComponent: () =>
      import('./auth/sign-in-page.component').then((m) => m.SignInPageComponent),
  },
  {
    path: 'auth/sign-up',
    loadComponent: () =>
      import('./auth/sign-up-page.component').then((m) => m.SignUpPageComponent),
  },
  {
    path: '',
    canMatch: [authGuard],
    loadComponent: () =>
      import('./movies/movie-search-page.component').then(
        (m) => m.MovieSearchPageComponent,
      ),
  },
  {
    path: 'movie/:id',
    canMatch: [authGuard],
    loadComponent: () =>
      import('./movies/movie-details-page.component').then(
        (m) => m.MovieDetailsPageComponent,
      ),
  },
  {
    path: 'my-ratings',
    canMatch: [authGuard],
    loadComponent: () =>
      import('./movies/my-ratings-page.component').then(
        (m) => m.MyRatingsPageComponent,
      ),
  },
  { path: '**', redirectTo: '' },
];
