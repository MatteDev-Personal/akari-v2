'use strict';

/**
 * Costruisce i comandi git pronti per il copia-incolla.
 * Nessuna esecuzione reale: tutto viene restituito come stringa.
 */
function buildCommands({ gitUsername, gitEmail, files, commitMessage, branch }) {
  const addCmd = files === 'all'
    ? 'git add .'
    : `git add ${files}`;

  // Escape del messaggio per usarlo in -m ""
  const safeMsg = commitMessage.replace(/"/g, '\\"');

  const lines = [
    `git config user.name "${gitUsername}"`,
    `git config user.email "${gitEmail}"`,
    addCmd,
    `git commit -m "${safeMsg}"`,
    `git push origin ${branch}`,
  ];

  return lines.join('\n');
}

module.exports = { buildCommands };
