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

The root and unknown URLs redirect to `/home`.

Authentication groups currently describe folder organization only. All routes are publicly accessible for development. No login, registration, password recovery, session storage, or access control is implemented. Connect a backend identity provider, add authentication and guest route guards, and enforce authorization on the server before production use. The current pages are explicit placeholders for that integration.

## Mobile viewport

The application root provides a centered 9:16 viewport, capped at 430px wide and sized to fit the browser height. Pages scroll inside this viewport. On small screens, the outer frame decoration is removed while the 9:16 ratio is retained. Each page owns its responsive content styles; the root only defines the viewport boundary.
