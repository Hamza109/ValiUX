# User Login — UI Implementation Brief

**Feature:** US-001 | **Date:** July 3, 2026

## Screens

### Login (`/login`)
- Centered card on responsive layout (mobile / tablet / desktop)
- Email + password fields, primary "Sign in" button
- Form-level error alert (`role="alert"`, `aria-live="polite"`)
- Loading: disabled submit + spinner during auth (GR-011)
- WCAG AA: labels, focus rings, keyboard submit (GR-014)

### Dashboard (`/dashboard`)
- Placeholder workspace post-login (protected)
- Header with user email and sign-out placeholder

## States
| State | Behavior |
|-------|----------|
| Default | Empty form, enabled submit |
| Loading | Disabled submit, spinner |
| Error | Generic "Invalid email or password" on 401 |
| Validation | Field-level messages before API call |
| Authenticated on `/login` | Redirect to `/dashboard` |

## Component map
- `LoginForm` → `useAuth` → `auth.service` → `POST /auth/login`
- `RouteGuard` wraps `(protected)/*`
- `AuthProvider` at root layout

## Tokens
- Tailwind utility classes; neutral palette; primary blue CTA
