# Akari — Bot Discord ITS ICT Torino

Bot Discord per il team Learning By Project. Gestisce task, musica, standup, commit e molto altro.

## Requisiti

- Node.js 20+
- Docker + Docker Compose (per deploy su VPS)
- Un token bot Discord
- Una chiave OpenRouter (per i comandi AI)

## Setup locale

```bash
cp .env.example .env
# Compila .env con i tuoi valori

cp config/make-webhooks.example.json config/make-webhooks.json
# Compila make-webhooks.json con gli URL dei tuoi scenari Make

npm install
node src/register-commands.js   # Registra i slash command su Discord
node src/index.js
```

## Deploy su VPS (Docker)

```bash
cp .env.example .env && nano .env
cp config/make-webhooks.example.json config/make-webhooks.json && nano config/make-webhooks.json

docker-compose build
docker-compose up -d
docker-compose logs -f
```

> `network_mode: host` nel docker-compose è necessario per la musica — funziona solo su Linux.

## Variabili d'ambiente

| Variabile | Descrizione |
|---|---|
| `DISCORD_TOKEN` | Token del bot |
| `DISCORD_CLIENT_ID` | ID applicazione Discord |
| `GUILD_ID` | ID del server Discord |
| `SOTTOPAGATO_ROLE_ID` | ID del ruolo autorizzato |
| `OPENROUTER_API_KEY` | Chiave API OpenRouter |
| `OPENROUTER_MODEL` | Modello LLM da usare (default: `mistralai/mistral-7b-instruct`) |

## Comandi

| Comando | Descrizione |
|---|---|
| `/music play` | Riproduce una canzone da YouTube |
| `/music stop/skip/pause/resume/queue` | Controlli player |
| `/task` | Gestione task via Make |
| `/commit` | Genera messaggio di commit con AI |
| `/review` | Review codice con AI |
| `/standup` | Standup giornaliero |
| `/remind` | Promemoria |
| `/vote` | Sondaggio rapido |
| `/sofferenza` | 💀 |
| `/help` | Lista comandi |

## File di configurazione

| File | Descrizione |
|---|---|
| `config/users.json` | Mappa Discord ID → info utente |
| `config/make-webhooks.json` | URL webhook Make (**non committare**) |
| `config/docs.json` | Documentazione interna per AI |
| `config/cookies.txt` | Cookie YouTube per VPS (**opzionale, non committare**) |
