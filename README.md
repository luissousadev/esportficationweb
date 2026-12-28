# Sportfication Web

Angular application with TypeScript, plain CSS, standalone components, strict type checking, and lazy-loaded pages. Code, file names, route paths, and initial UI copy use English.

## Development

```bash
npm ci
npm start
```

Open http://localhost:4200. Use a Node.js version supported by Angular 22 (see https://angular.dev/reference/versions).

```bash
npm run build
npm test -- --watch=false
```

## Structure

```text
src/app/
  core/
    auth/
  pages/
    authenticated/
      home/
      account/
    unauthenticated/
      login/
      forgot-password/
      sign-up/
  app.config.ts
  app.routes.ts
```

Each page owns its TypeScript component, complete HTML template (including its header and navigation), and CSS stylesheet. Routes load pages directly, without shared layout components. Global CSS contains only base document styles. Use English kebab-case for files, folders, and URLs, PascalCase for classes, and camelCase for variables and methods.

## Routes

| URL                | Page group      |
| ------------------ | --------------- |
| `/home`            | Authenticated   |
| `/account`         | Authenticated   |
| `/login`           | Unauthenticated |
| `/forgot-password` | Unauthenticated |
| `/sign-up`         | Unauthenticated |

The root and unknown URLs redirect to `/home`. Signed-out users are sent to `/login`, and signed-in users are sent from the unauthenticated pages to `/home`.

Every page opened from another page has a Back link to its parent: `/forgot-password` and `/sign-up` return to `/login`, and `/account` returns to `/home`. `/login` and `/home` are the root screens and have none. New inner pages must include one.

## Mock authentication

`src/app/core/auth` simulates a backend. Log in with the fictional account `demo@sportfication.test` / `Demo1234`, or create one at `/sign-up`.

- Accounts created at `/sign-up` live in memory and disappear when the page reloads. The current session (name and email only) lasts until the tab closes or the user logs out.
- `/forgot-password` only shows the confirmation. No email is sent.
- Route guards run in the browser and do not protect data. Replace the `AuthService` method bodies with API calls and enforce authorization on the server before production use.

## Smartphone frame

The application root (`src/app/app.html` and `app.css`) draws every page inside a smartphone mockup with a bezel, side buttons, a status bar, and a home indicator. The time and the signal and battery icons are decorative. Pages scroll inside the screen area. On real phones the mockup is removed and the app fills the screen. Each page owns its responsive content styles.

## Deployment

`vercel.json` configures the Vercel build and sends every route to `index.html`, so opening `/login` directly works. Once the repository is connected to a Vercel project, each push to `main` publishes to production.
