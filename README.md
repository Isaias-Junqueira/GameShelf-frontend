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

Open:

```text
http://localhost:4200
```

## Build

```powershell
npm run build
```

## API integration

The app has a demo login page and CRUD screens for studios and games. Sign in
with username `demo` and the demo password entered when the backend starts.
There is no public registration. All demo sessions share the same library.

The Angular app sends session cookies and CSRF tokens to the backend. The API
must be running before signing in. The frontend consumes:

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
