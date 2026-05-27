# Configurazione Make (ex Integromat)

## Prerequisiti
- Account Make gratuito (1000 operazioni/mese)
- Workspace Notion con i database del progetto

## Per ogni azione (es. task_add)

1. Vai su make.com → Crea nuovo Scenario
2. Aggiungi un modulo **Webhooks → Custom Webhook**
3. Copia l'URL generato
4. Aggiungi un modulo **Notion → Create a Database Item**
   - Connetti il tuo account Notion
   - Seleziona il database corretto
   - Mappa i campi ricevuti dal webhook
5. Salva e attiva lo scenario
6. Incolla l'URL in `config/make-webhooks.json` sotto la chiave corretta

## Azioni da configurare

| Chiave | Azione Notion | Payload ricevuto |
|--------|---------------|------------------|
| `task_add` | Crea item nella Lista Task | `{ titolo, assegnatario, scadenza, creato_da }` |
| `task_list` | Legge tutti gli item aperti | `{}` → risponde `{ tasks: [{id, titolo, assegnatario, scadenza, stato}] }` |
| `task_done` | Aggiorna stato a "Completato" | `{ id }` |
| `task_delete` | Elimina item | `{ id }` |
| `task_mine` | Legge item filtrati per assegnatario | `{ assegnatario }` → risponde `{ tasks: [...] }` |
| `scadenze` | Legge eventi dal Calendario | `{}` → risponde `{ scadenze: [{titolo, data}] }` |
| `sprint` | Conta item per stato dalla Kanban | `{}` → risponde `{ stati: { "Da fare": N, "In corso": N, "Completato": N } }` |
| `post` | Crea item nella sezione Post | `{ testo, autore, data }` |

## Formato risposta atteso da Make

Per i comandi che mostrano dati (task_list, task_mine, scadenze, sprint), Make deve
rispondere con JSON nel body della risposta HTTP. Esempi:

### task_list / task_mine
```json
{
  "tasks": [
    { "id": "abc123", "titolo": "Implementare login", "assegnatario": "Matteo", "scadenza": "2024-12-31", "stato": "In corso" }
  ]
}
```

### scadenze
```json
{
  "scadenze": [
    { "titolo": "Consegna sprint 3", "data": "2024-12-15" }
  ]
}
```

### sprint
```json
{
  "stati": {
    "Da fare": 4,
    "In corso": 2,
    "Completato": 10
  }
}
```
