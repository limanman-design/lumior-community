import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { build } from 'vite';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const noop = () => {};
const card = (kind, values = {}) => ({
  id: `toolbar-${kind}`, kind, title: 'Selected research', body: '',
  x: 0, y: 0, width: 360, ...values,
});
const pdf = { url: 'https://example.invalid/research.pdf', name: 'Research.pdf', size: 100, pages: 2, thumbnail: '' };
const excerpt = {
  sourceId: 'source-pdf', sourceTitle: 'Original research', pdf,
  mark: { id: 'quote', text: 'Quoted passage', fragments: [{ page: 2 }] },
};
const shared = ['Ask AI about this card', 'Expand card', 'Add to card box', 'More card actions'];
const fixtures = [
  { name: 'note', card: card('note'), actions: [...shared, 'Fit to content'] },
  { name: 'image', card: card('image', { image: 'https://example.invalid/image.png' }), actions: [...shared, 'Rotate left 45°', 'Add note'] },
  { name: 'PDF', card: card('pdf', { pdf }), actions: ['Ask AI about this card', 'Preview PDF', 'Add to card box', 'More card actions'] },
  { name: 'sidebar note passage', card: card('note', { title: '', contentRole: 'notePage', sourceContentId: 'origin' }), actions: [...shared, 'View source note', 'Fit to content'] },
  { name: 'note excerpt', card: card('note', { pdfExcerpt: excerpt }), actions: [...shared, 'View original PDF', 'Fit to content'] },
  { name: 'image excerpt', card: card('image', { pdfExcerpt: excerpt }), actions: [...shared, 'Rotate left 45°', 'View original PDF'] },
  { name: 'video', card: card('video', { video: { url: 'https://example.invalid/video.mp4', poster: '', duration: 10 } }), actions: [...shared, 'Read existing captions'] },
  { name: 'linked database', card: card('database', { databaseRef: { databaseId: 'research' } }), actions: ['Expand card', 'More card actions'] },
];

const sortLabels = labels => [...labels].sort((left, right) => left.localeCompare(right));
function buttonLabels(markup) {
  return sortLabels([...markup.matchAll(/<button\b[^>]*\baria-label="([^"]*)"/g)].map(match => match[1]));
}

void test('top card toolbar preserves the visible actions for each selected card type', async context => {
  const temporary = await mkdtemp(join(root, 'tests', '.canvas-card-toolbar-'));
  try {
    const entry = join(temporary, 'fixture.tsx');
    await writeFile(entry, `
      import React from 'react';
      import { DropdownMenu } from '../../components/ui/dropdown-menu';
      import { CanvasRemovalMenu } from '../../app/canvas-removal-menu';
      export { CanvasCardToolbar } from '../../app/canvas-card-toolbar';
      export function RemovalFixture({ hasDatabase }) {
        return <DropdownMenu open><CanvasRemovalMenu hasDatabase={hasDatabase} onRemove={() => {}} onRecycle={() => {}} /></DropdownMenu>;
      }
    `);
    await build({
      configFile: false,
      logLevel: 'silent',
      resolve: { alias: { '@': root } },
      build: {
        ssr: entry,
        outDir: temporary,
        emptyOutDir: false,
        minify: false,
        rolldownOptions: { output: { format: 'es', entryFileNames: 'toolbar.mjs' } },
      },
    });
    const { CanvasCardToolbar, RemovalFixture } = await import(pathToFileURL(join(temporary, 'toolbar.mjs')).href);
    const render = (currentCard, compact = false) => renderToStaticMarkup(React.createElement(CanvasCardToolbar, {
      card: currentCard, compact, onAction: noop, onFitContent: noop, onImageNote: noop,
    }));

    for (const fixture of fixtures) {
      await context.test(`${fixture.name} keeps its applicable primary actions`, () => {
        const markup = render(fixture.card);
        assert.match(markup, /role="toolbar"/);
        assert.deepEqual(buttonLabels(markup), sortLabels(fixture.actions));
        if (fixture.card.kind === 'image') {
          const actions = [...markup.matchAll(/<button\b[^>]*\baria-label="([^"]*)"/g)].map(match => match[1]);
          assert.equal(actions[actions.indexOf('Expand card') + 1], 'Rotate left 45°');
        }
        assert.doesNotMatch(markup, /aria-label="Add to sidebar"/);
      });
      await context.test(`${fixture.name} compact mode retains chat, open, card box and overflow access`, () => {
        const markup = render(fixture.card, true);
        assert.match(markup, /class="canvas-card-toolbar is-compact"/);
        const secondary = new Set(['Fit to content', 'Add note', 'View original PDF', 'View source note']);
        assert.deepEqual(buttonLabels(markup), sortLabels(fixture.actions.filter(action => !secondary.has(action))));
      });
    }

    await context.test('image note state is exposed without treating PDF image excerpts as image notes', () => {
      const empty = render(card('image'));
      const annotated = render(card('image', { body: 'Image observation' }));
      assert.match(empty, /<button\b[^>]*aria-label="Add note"[^>]*aria-pressed="false"/);
      assert.match(annotated, /<button\b[^>]*aria-label="Add note"[^>]*aria-pressed="true"/);
      assert.ok(!buttonLabels(render(card('image', { body: 'Excerpt observation', pdfExcerpt: excerpt }))).includes('Add note'));
    });
    await context.test('the toolbar identifies the selected card and original PDF page for excerpts', () => {
      assert.match(render(card('note', { title: 'Specific selection' })), /aria-label="Actions for Specific selection"/);
      assert.match(render(card('note', { pdfExcerpt: excerpt })), /aria-label="Actions for Research\.pdf · Page 2"/);
    });
    await context.test('shared removal menu renders database guidance inside a valid menu group', () => {
      const regular = renderToStaticMarkup(React.createElement(RemovalFixture, { hasDatabase: false }));
      const database = renderToStaticMarkup(React.createElement(RemovalFixture, { hasDatabase: true }));
      for (const markup of [regular, database]) {
        assert.match(markup, /Remove from whiteboard/);
        assert.match(markup, /Move to trash/);
      }
      assert.doesNotMatch(regular, /aria-disabled="true"/);
      assert.match(database, /aria-disabled="true"/);
      assert.match(database, /Deselect them to move other cards to trash/);
    });
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
});
