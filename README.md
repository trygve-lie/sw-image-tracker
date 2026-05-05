# sw-image-tracker

A prototype exploring how a service worker can be used to detect and report images that fail to load due to server-side HTTP errors.

## Install

```sh
npm install
```

## Run

```sh
npm start
```

Open [http://localhost:5000](http://localhost:5000) in your browser.

## Description

When images fail to load on a page — because the server returns a 404 or 500 — the browser silently shows a broken image icon. There is no built-in mechanism to report these failures back to the server in a structured way, and they are easy to miss in production.

This repo explores using a service worker to intercept image requests and detect when the server responds with an error status. Successful loads are ignored. Failures are collected in an in-memory queue and flushed to a reporting endpoint in batches, either when ten failures have accumulated or every fifteen seconds — whichever comes first.

The approach avoids sending one HTTP request per failure, which would be noisy and wasteful. Instead, failures are grouped and sent together, making the reporting lightweight enough to run passively in the background without affecting the user.

### Pages

There are four pages to navigate between, each loading a single image:

| Page | Image | HTTP status | Logged |
|------|-------|-------------|--------|
| OK 1 | `/images/alpaca.webp` | 200 | No |
| OK 2 | `/images/alpaca.webp` | 200 | No |
| 404  | `/images/missing.webp` | 404 | Yes |
| 500  | `/images/error.webp` | 500 | Yes |

### Reporting

The service worker reports batched failures to `POST /api/image-failures` as a JSON array:

```json
[
  { "pathname": "/images/missing.webp", "status": 404, "timestamp": 1746000000000 },
  { "pathname": "/images/error.webp",   "status": 500, "timestamp": 1746000001000 }
]
```

The server logs each received batch to the console. Open the browser DevTools and check the service worker console to follow along on the client side.
