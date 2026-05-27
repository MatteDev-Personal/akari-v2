'use strict';

function isSottopagato(member) {
  return member.roles.cache.has(process.env.SOTTOPAGATO_ROLE_ID);
}

module.exports = { isSottopagato };
