import React from 'react';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { compile } from '@tailwindcss/node';
import { Scanner } from '@tailwindcss/oxide';
import { AdminPreview, groups } from '../src/demo/AdminPreview';

const output = resolve(process.argv[2] ?? 'dist/admin-demo');
const base = process.cwd();
const compiler = await compile("@import 'tailwindcss' source(none);", { base, onDependency() {} });
const scanner = new Scanner({ sources: [{ base, pattern: 'src/demo/AdminPreview.tsx', negated: false }] });
const css = compiler.build(scanner.scan());
mkdirSync(output, { recursive: true });
writeFileSync(join(output, 'styles.css'), css);

for (const { id } of groups.flatMap(group => group.items)) {
  const location = id === 'overview' ? '/admin-demo' : `/admin-demo/${id}`;
  const page = renderToStaticMarkup(
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex, nofollow" />
        <title>Admin Panel Preview | GLOBAL E-MARKETPLACE</title>
        <link rel="stylesheet" href="/admin-demo/styles.css" />
      </head>
      <body><StaticRouter location={location}><AdminPreview /></StaticRouter></body>
    </html>,
  );
  writeFileSync(join(output, `${id}.html`), `<!doctype html>${page}`);
}
