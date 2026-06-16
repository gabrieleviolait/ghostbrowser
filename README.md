# Ghost Browser

Minimal fast private browser built with Electron.

## Panoramica

Ghost Browser è un browser minimale orientato alla privacy, sviluppato con Electron. Questo repository contiene il sorgente dell'app, inclusi il processo principale (`src/main.js`), il preload (`src/preload.js`) e l'interfaccia renderer (`src/renderer/`).

Nota: il progetto è stato rinominato da `gv-private-browser` a `ghostbrowser`.

## Requisiti

- Node.js (consigliata versione LTS recente)
- npm

## Installazione

Esegui nella cartella del progetto:

```bash
npm install
```

## Esecuzione durante lo sviluppo

Avvia l'app in modalità sviluppo:

```bash
npm run start
```

## Creazione dei pacchetti (distribuzione)

Questo progetto usa `electron-builder` per la generazione dei pacchetti. Per creare una build:

```bash
npm run pack    # output in modalità directory
npm run dist    # genera i pacchetti per la piattaforma
```

Le impostazioni di build si trovano in `package.json` sotto la chiave `build`.

## API Renderer → Main

L'API esposta al renderer è disponibile in `window.ghostBrowser` (in precedenza `window.gvBrowser`). Funzioni utili:

- `navigate(input)` — naviga a un URL o ricerca
- `back()`, `forward()`, `reload()`, `stop()`, `home()`
- `getState()` — ottiene lo stato attuale
- `clearData()` — cancella cache e storage della sessione

## File principali

- `src/main.js` — processo principale dell'app
- `src/preload.js` — espone l'API sicura a renderer
- `src/renderer/app.js` — logica dell'interfaccia utente
- `src/renderer/index.html` — markup UI

## Note sulla privacy

La sessione di navigazione è in memoria (partition non persistente), quindi cookie e cache vengono rimossi alla chiusura dell'app.

## Autore e licenza

Author: Gabriele Viola

License: MIT