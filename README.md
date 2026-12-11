# simpail

A macOS desktop email client with a local MCP server, so local agents can read and act on
your email.

Built with Electron, TypeScript and Vue.

## Status

Early development. Today the app signs in to Gmail (read-only) and shows a paged inbox.
The MCP server is planned.

## How it works

- **Main process** (`src/main/`): the app logic. It is a modular monolith with Domain-Driven
  Design and hexagonal (ports and adapters) architecture. Mail providers, such as Gmail, are
  adapters.
- **Preload** (`src/preload/`): the safe bridge between the main process and the UI.
- **Renderer** (`src/renderer/`): the Vue UI.

Tokens and secrets stay in the main process. They never go to the UI.

Read [AGENTS.md](AGENTS.md) for the code rules and [docs/adr/](docs/adr/) for the design
decisions.

## Setup

### Install

```bash
pnpm install
```

### Gmail sign-in

1. In Google Cloud Console, create an OAuth client of type "Desktop app".
2. On the OAuth consent screen, add your Google account as a test user.
3. Copy `.env.example` to `.env.local` and fill in `MAIN_VITE_GMAIL_CLIENT_ID` and
   `MAIN_VITE_GMAIL_CLIENT_SECRET`. Never commit `.env.local`.

### Development

```bash
pnpm dev
```

### Checks

```bash
pnpm lint
pnpm format:check
pnpm test
pnpm build
```

### Package

```bash
pnpm build:mac    # macOS
pnpm build:win    # Windows
pnpm build:linux  # Linux
```

## License

simpail uses the [PolyForm Noncommercial License 1.0.0](LICENSE.md).
You can use, change and share it for free for noncommercial purposes.
Commercial use, including commercial redistribution, is not permitted.
