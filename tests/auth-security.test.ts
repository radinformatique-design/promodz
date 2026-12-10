import test from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { hashPassword, verifyPassword, validatePasswordPolicy, generateTempPassword } from '../lib/password';
import { createSignedSessionToken, SESSION_COOKIE_NAME, verifySignedSessionToken } from '../lib/apiAuth';
import { stripSensitive } from '../lib/serverAuth';
import { proxy } from '../proxy';

test('hash scrypt : vérification correcte et rejet des mauvais mots de passe', async () => {
  const h = await hashPassword('MotDePasse#2026');
  assert.ok(h.startsWith('scrypt$'));
  assert.notEqual(h, await hashPassword('MotDePasse#2026')); // sel aléatoire
  assert.equal(await verifyPassword('MotDePasse#2026', h), true);
  assert.equal(await verifyPassword('motdepasse#2026', h), false);
  assert.equal(await verifyPassword('', h), false);
  assert.equal(await verifyPassword('x', null), false);
  assert.equal(await verifyPassword('x', 'password123'), false); // jamais de comparaison en clair
});

test('politique de mot de passe et mot de passe temporaire', () => {
  assert.ok(validatePasswordPolicy('court'));
  assert.equal(validatePasswordPolicy('assezlong1'), null);
  const t = generateTempPassword();
  assert.equal(t.length, 12);
  assert.equal(validatePasswordPolicy(t), null);
});

test('jeton de session : signature falsifiée ou expirée refusée', () => {
  const token = createSignedSessionToken({ userId: 'u1', email: 'a@b.dz', roleId: 'r', type: 'CENTRAL' });
  assert.equal(verifySignedSessionToken(token)?.userId, 'u1');
  const [payload] = token.split('.');
  assert.equal(verifySignedSessionToken(`${payload}.signaturebidon`), null);
  const forged = Buffer.from(JSON.stringify({ userId: 'u1', email: 'a@b.dz', roleId: 'role-admin', type: 'CENTRAL', exp: Date.now() + 1e6 })).toString('base64url');
  assert.equal(verifySignedSessionToken(`${forged}.${token.split('.')[1]}`), null);
  const expired = createSignedSessionToken({ userId: 'u1', email: 'a@b.dz', roleId: 'r', type: 'CENTRAL' }, -1);
  assert.equal(verifySignedSessionToken(expired), null);
});

test('stripSensitive retire les champs secrets', () => {
  const clean = stripSensitive({ id: '1', email: 'a@b.dz', password_hash: 'x', password: 'y' });
  assert.deepEqual(clean, { id: '1', email: 'a@b.dz' });
});

test('proxy : /api/* exige une session, sauf routes publiques', async () => {
  const anon = proxy(new NextRequest('http://localhost/api/chantiers'));
  assert.equal(anon.status, 401);

  assert.notEqual(proxy(new NextRequest('http://localhost/api/auth/login', { method: 'POST' })).status, 401);
  assert.notEqual(proxy(new NextRequest('http://localhost/api/health')).status, 401);

  const token = createSignedSessionToken({ userId: 'u1', email: 'a@b.dz', roleId: 'r', type: 'CENTRAL' });
  const authed = proxy(new NextRequest('http://localhost/api/chantiers', { headers: { cookie: `${SESSION_COOKIE_NAME}=${token}` } }));
  assert.notEqual(authed.status, 401);
});

import { scopeBootstrapData } from '../lib/bootstrapScope';

test('bootstrap : un utilisateur CHANTIER ne reçoit que ses chantiers et aucune donnée centrale', () => {
  const data = {
    chantiers: [{ id: 'c1' }, { id: 'c2' }],
    comptesBancaires: [{ id: 'b1' }],
    auditLogs: [{ id: 'a1', chantier_id: 'c1' }],
    articlesStock: [{ id: 's1', chantier_id: 'c1' }, { id: 's2', chantier_id: 'c2' }, { id: 's3', chantier_id: null }],
    transfertsInterChantier: [{ id: 't1', chantier_source_id: 'c2', chantier_cible_id: 'c1' }, { id: 't2', chantier_source_id: 'c2', chantier_cible_id: 'c3' }],
    lotsTravaux: [{ id: 'l1', chantier_id: 'c1' }, { id: 'l2', chantier_id: 'c2' }],
    metres: [{ id: 'm1', lot_id: 'l1' }, { id: 'm2', lot_id: 'l2' }],
    fournisseurs: [{ id: 'f1' }]
  };
  const scoped = scopeBootstrapData(data, { type: 'CHANTIER', chantiers_assignes: ['c1'] }) as typeof data;
  assert.deepEqual(scoped.chantiers, [{ id: 'c1' }]);
  assert.deepEqual(scoped.comptesBancaires, []);
  assert.deepEqual(scoped.auditLogs, []);
  assert.deepEqual(scoped.articlesStock.map(a => a.id), ['s1']);
  assert.deepEqual(scoped.transfertsInterChantier.map(t => t.id), ['t1']);
  assert.deepEqual(scoped.metres.map(m => m.id), ['m1']);
  assert.equal(scoped.fournisseurs.length, 1);
  // Utilisateur central : inchangé
  assert.equal(scopeBootstrapData(data, { type: 'CENTRAL' }), data);
});
