# GameShelf Frontend

Angular frontend for the GameShelf API.

## Technologies

- Angular 22
- TypeScript
- SCSS
- Angular Router
- Angular HttpClient

## Requirements

- Node.js 24
- npm
- Angular CLI 22
- GameShelf Spring Boot API running on `http://localhost:8080`

## Run locally

```powershell
cd C:\Users\netoi\IdeaProjects\gameshelf-frontend
npm start
```

The root URL opens the animated GameShelf welcome screen. **Login / Sign in**
opens the login page; **Create account** opens registration. After a successful
login, the app opens the studios library.

Open:

```text
http://localhost:4200
```

## Build

```powershell
npm run build
```

## API integration

The app has login and account registration screens plus CRUD screens for
studios and games. New accounts require a confirmed email before signing in;
the confirmation message is available in the local Mailpit inbox at
`http://localhost:8025`. Legacy accounts can attach and confirm an email at
`/recover-account` without losing their library. The `demo` account remains
available with the password entered when the backend starts.

Start Mailpit from the backend repository with `docker compose up -d mailpit`
before registering a local account.

The Angular app sends session cookies and CSRF tokens to the backend. The API
must be running before signing in. The frontend consumes:

```text
POST   http://localhost:8080/api/auth/register
POST   http://localhost:8080/api/auth/verify-email
POST   http://localhost:8080/api/auth/verification/resend
POST   http://localhost:8080/api/auth/login
POST   http://localhost:8080/api/auth/logout
```

```text
GET    http://localhost:8080/api/studios
POST   http://localhost:8080/api/studios
PUT    http://localhost:8080/api/studios/{id}
DELETE http://localhost:8080/api/studios/{id}

GET    http://localhost:8080/api/games
POST   http://localhost:8080/api/games
PUT    http://localhost:8080/api/games/{id}
DELETE http://localhost:8080/api/games/{id}
```

The Spring Boot backend must allow CORS for `http://localhost:4200`.

## Manual play time

Game cards allow entering and saving play time in the current browser using
`localStorage`. This is not sent to the API or stored in PostgreSQL.
