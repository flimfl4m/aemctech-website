// After a build, the first API call publishes the catalogue. On a real server, Deploy's health check does it.
export default async function setup() { const r = await fetch(`${process.env.BASE ?? 'http://127.0.0.1:4540'}/api/catalog.php`); await r.arrayBuffer(); if (!r.ok) throw new Error('The preview is not running: npm run preview'); }
