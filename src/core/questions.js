// Fixed tables are column-major. Coordinates are for the current board only.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./cloze.js'));
  else root.Etudes.questions = factory(root.Etudes.cloze);
})(globalThis, function (cloze) {
  'use strict';

  function cellGap(block, c, r) {
    const [answer, ...alts] = [].concat(block.answers[c][r]);
    return cloze.gap('cell', null, '', answer, { alts, exact: !!block.exact });
  }

  function fromTable(topicId, table) {
    const questions = [];
    table.blocks.forEach((block, b) => {
      block.cols.forEach((col, c) => {
        block.rows.forEach((label, r) => {
          let row = label;
          if (topicId === 'pronouns') {
            if (label === 'sie') row += block.rows.indexOf(label) === r ? ' (Sg.)' : ' (Pl.)';
            if (label === 'Sie') row += ' (formal)';
          }
          const gap = cellGap(block, c, r);
          const group = block.title || table.title;
          const column = col.label || col.head;
          let prompt = row + ' · ' + column;
          if (topicId === 'prepositions') prompt = row;
          if (topicId === 'passive') prompt = col.head + ' · ' + row + ' ___ ' + col.sub.replace(/^\+ /, '');
          if (topicId === 'nominal' && row === 'falls' && c === 0) prompt = 'falls · Präposition mit Dativ';
          if (topicId === 'nominal' && c === 1) prompt = row + ' → ' + cellGap(block, 0, r).answer + ' + Kasus';
          if (block.cls === 'k-possessive' && block.exact) prompt = row + ' → Possessivartikel';
          questions.push({
            id: JSON.stringify([topicId, group, row, col.head]), topicId, b, c, r,
            group, prompt, gap, correction: table.endings ? cloze.display(gap.answer) : gap.answer,
          });
        });
      });
    });
    return questions;
  }

  return { cellGap, fromTable };
});
