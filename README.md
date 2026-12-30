# Sportfication Web

Angular application with TypeScript, plain CSS, standalone components, strict type checking, and lazy-loaded pages. Code, file names, and route paths use English. All text shown to users is in Brazilian Portuguese (pt-BR), including dates and numbers.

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
  core/          business rules, services, and data contracts
    auth/ game-profile/ milestones/ platform/ profile/ progress/ runs/ tracking/
  layout/        tab bar of the authenticated screens
  shared/        page header, run states, route map, theme button, and format pipes
  pages/
    authenticated/
      home/ run/ history/ run-detail/ evolution/ profile/ goal/ game-profile/ onboarding/
    unauthenticated/
      login/ forgot-password/ sign-up/
  app.config.ts
  app.routes.ts
```

Each page owns its component, template, and specific styles. Authenticated pages also use the shared header, the tab layout, and the building blocks in `src/styles.css`. Use English kebab-case for files, folders, and URLs, PascalCase for classes, and camelCase for variables and methods.

## Routes

| URL                 | Page group      | Back opens                                 |
| ------------------- | --------------- | ------------------------------------------ |
| `/home`             | Authenticated   | None (root)                                |
| `/run`              | Authenticated   | `/home`                                    |
| `/history`          | Authenticated   | `/home`                                    |
| `/history/:id`      | Authenticated   | `/history`                                 |
| `/evolution`        | Authenticated   | `/home`                                    |
| `/profile`          | Authenticated   | `/home`                                    |
| `/goal`             | Authenticated   | `/profile`                                 |
| `/complete-profile` | Authenticated   | `/profile`                                 |
| `/onboarding/:step` | Authenticated   | Previous step, then `/login` or `/profile` |
| `/login`            | Unauthenticated | None (root)                                |
| `/forgot-password`  | Unauthenticated | `/login`                                   |
| `/sign-up`          | Unauthenticated | `/login`                                   |

The root and unknown URLs redirect to `/login`. New inner pages must include a Back link. `/account` redirects to `/profile`.

## Themes

The app has a light and a dark mode. It follows the device until the user taps the theme button at the top of any screen, and the choice is kept in this browser (`core/platform/theme.service.ts`).

- All colors are variables in `src/styles.css`, with one set per theme. Components must not use fixed colors, except on the blue highlight cards and the route map.
- Shared shapes (cards, buttons, fields) are also in `src/styles.css`. Red is only for errors and small details.
- The logo is dark blue, so it always sits on a white circle.

## Prototype scope

Covers the "Sprint 0 / Mockup" cut of the agile backlog v1.0: US01, US02, US03, US06, US07, and US15 (backlog v1.1), plus US08 and parts of US10. Everything is fictional. The GPS run covers US04, US05, and the location part of US09. The test on real devices (US12), the pilot (US11), and EP06 are not done.

### Onboarding

On the first access of an account, `/login` and `/sign-up` open three questions, one per screen: comfortable distance today, runs per week, and first objective. They end in a summary and are saved as the runner profile in this browser. The next logins go straight to `/home`.

- The answers never change the weekly goal. The demo account starts with the backlog goal of 3, and new accounts set theirs on `/goal`.
- The objective chooses which weekly number appears on Home: longest run, average pace, completed runs, or total distance.
- The answers can be edited from the profile. Leaving before the end shows the questions again on the next login.
- Inner pages still open without a profile, and Home invites the user to answer.

### Complete profile and gamification

`/complete-profile` asks for birth date, country, gender ("Prefiro não informar" is a valid answer), weight (kg), height (cm), and limitations or illnesses ("none" is a valid answer). The gamification, which today is only the milestone, starts when the six are filled in. A profile saved before a field existed keeps its answers and asks only for what is missing. The goal, history, and evolution do not depend on it.

- These include health data. They are saved only in this browser, are not logged or sent anywhere, and can be edited or deleted. Use fictional data in the prototype.
- The app does not use the conditions to suggest training. Define the legal basis, consent, retention, and professional review before connecting a backend or suggesting anything.
- The accepted ranges (age 10 to 110, 20 to 300 kg, 100 to 250 cm) only catch typing mistakes and are provisional.

### GPS run

`/run` explains why the location is needed, asks for permission after a tap, shows where the user is, and records time, distance, pace, and route.

- Tapping "Finalizar" pauses the run at once (clock, distance, and route), before the confirmation, because the user has already stopped. "Continuar" closes the confirmation and resumes at once, from the same point, even if the run was already paused.
- Pauses do not count. The capture stops on pause, at the end, and when the permission is revoked.
- Weak readings (worse than 35 m), noise, and impossible jumps do not become distance. After 30 seconds without a good reading, the stretch is left out of the distance and the pace, and the run says so. These limits (`core/tracking/run-session.ts`) are provisional until US12.
- A run without measured distance is saved as not completed, with no distance.
- Finishing is idempotent by session id. If saving fails, the run stays open to try again. A page closed during a run brings it back paused.
- Recorded runs replace the fictional ones on every screen and use the real date, so they are never added up. Deleting all of them brings the demo back.
- Routes are personal data. They stay in this browser, are not logged or sent, and can be deleted with the run.
- The street map is on until the user hides it. The browser loads tiles from OpenStreetMap, which then knows the region on the screen. The app says so before asking for the location and below the map. Follow its [tile usage policy](https://operations.osmfoundation.org/policies/tiles/) and choose a provider with a service agreement before a real launch.
- Browsers only give the location on HTTPS or localhost, and stop it when the screen is locked or the page is in background. The app keeps the screen on when the browser allows it, but does not promise background capture.

### Goals and workouts

Shown in this order: workout, day, week, and month (backlog v1.6, EP07). There is no new gamification: the milestone still depends only on the weekly goal.

- **Period goals** (`core/goals/goals.ts`, `/goals` to follow and `/goal` to edit) are optional and independent, one per period, each measured in runs, km, or minutes. The app never derives one from another. A completed run counts once in the day, week, and month in which it started, with its total distance and time (without pauses), with or without a workout. The percentage only shows 100% when the goal is reached.
- **Workouts** (`core/workouts`, `/workouts`) have their own goal, in one of three formats: intervals (1 to 50 repetitions of 100 m to 42 km, with 0 to 10 min of rest), time (1 to 600 min, and the app measures the distance), or distance (0.1 to 100 km). The form has no suggested values: repetitions, km, and rest (minutes and seconds, 0 for none) are typed and required. Workouts can be created, edited, duplicated, and deleted. The date is optional and uses the device date, not the demo one. Each run keeps its own copy of the workout.
- `/run?workout=<id>` runs a workout, and `/run` is a free run. `core/workouts/workout-progress.ts` moves through the steps: an interval ends by GPS distance (the moment is estimated between two readings), then the rest counts down by itself and can be skipped. There is no rest after the last interval. The phone vibrates on each change, where it is supported.
- **Pace** (`core/workouts/pace.ts`, `/workouts/:id/pace`, right after the workout form): none, steady (one target), or varied (one per interval, or 2 to 20 stretches that add up to the workout). Targets are typed, from 2:00 to 20:00 min/km. If a change to the workout leaves paces that no longer match, it cannot start before a review.
- **Pace readings** (`core/tracking/pace-readings.ts`): instant (average of the last 20 s in movement), lap (interval, stretch, or km), and total of the workout. Pauses, rests, GPS gaps, and what comes after the goal are left out. Each one is compared with its target in text, with a tolerance of 5 s/km (provisional), and the route is drawn with a different line for on pace, faster, and slower. The comparison never changes the goal or the milestone.
- Pausing and "Finalizar" also stop the workout and the rest. A page closed during a workout brings it back paused, in the same step.
- The rest counts in the totals of the run, but not in the time, distance, or pace of the intervals.
- Reaching the goal does not end the run. The result is the one at that moment, and the rest of the run only counts in its totals. Finishing before saves "Meta não atingida" with what was done, such as "7 de 10 tiros". This is separate from the status of the run.
- All limits are provisional.

### Demo scenarios

The clock is fixed at Saturday, December 26, 2026 (`core/platform/clock.ts`). The demo account has a weekly goal of 3, two completed runs (5 km and 8 km), and one not completed. It is already registered as "Usuário demonstração" and opens with "Ver demonstração" on the login screen, without a password. It follows the same rules as any account, including the three questions. Each tap on the button starts from zero and deletes what the previous demonstration left in this browser. Reloading keeps the open one, and the accounts of people are never affected. Other accounts start without runs or a goal and always use the real date.

Open the app with one of these parameters to show other situations. The choice lasts until the tab closes.

| Parameter                | Situation                                              |
| ------------------------ | ------------------------------------------------------ |
| `?scenario=default`      | 2/3 runs, 67%                                          |
| `?scenario=goal-reached` | 3/3 runs, and the milestone if the profile is complete |
| `?scenario=empty`        | No runs                                                |
| `?scenario=error`        | First load fails, then "Tentar de novo" works          |

Provisional rules, pending confirmation by the Product Owner:

- A valid run is completed and has distance and duration. Each run counts once.
- The week goes from Monday to Sunday, in local time.
- The only milestone is the first week in which the weekly goal is reached. It requires the complete profile, is celebrated once per account, and can be turned off in the profile.

Known limits: the goal, preferences, and milestone are saved only in the browser, and `RunRepository` still points to the mock adapter. Point it to an API adapter when the backend exists.

## Local accounts

The demonstration version works without a server. Accounts exist only in the browser where they were created, and nothing is sent anywhere.

- `/sign-up` saves the account (`core/auth/auth.service.ts`) in `localStorage`, once per email. The password is never stored, only a code derived from it (PBKDF2, `core/auth/password.ts`).
- `/login` checks the email and password. The session stays after the browser closes, until "Sair", which deletes no data. Inner pages require it (`sessionGuard`).
- `/forgot-password` asks for the email of a local account and sets the new password on the same screen. Without an email there is no way to confirm the identity, so whoever has the device can do it.
- Goals, workouts, runs, and profiles are saved by account id. Another device or browser does not see them, and clearing the browser data deletes everything.
- This separates people who share a device, but it is not real security. Before production use, connect `AuthService` to a backend and enforce authorization on the server.

## Offline use

The production build has a service worker (`ngsw-config.json`) that keeps the app in the browser on the first visit, so it later opens without internet. The GPS run assumes a connection, which it needs for the street map, but a run is not stopped or lost if the connection drops. A new version is downloaded in background and applied on the next visit to `/login` or `/home`, never during a run (`core/platform/app-updates.ts`). `npm start` has no service worker.

## Smartphone frame

The application root (`src/app/app.html` and `app.css`) draws every page inside a smartphone mockup with only a bezel and side buttons. Pages scroll inside the screen area. On real phones the mockup is removed and the app fills the screen. Each page owns its responsive content styles.

## Deployment

`vercel.json` configures the Vercel build and sends every route to `index.html`, so opening `/login` directly works. Once the repository is connected to a Vercel project, each push to `main` publishes to production.
