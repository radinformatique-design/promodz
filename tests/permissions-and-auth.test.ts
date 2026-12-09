import test from 'node:test';
import assert from 'node:assert/strict';
import { getAllowedNavItemsForUser, isNavAllowedForUser } from '../lib/modularPermissions';
import { createSignedSessionToken, verifySignedSessionToken } from '../lib/apiAuth';
import type { Utilisateur } from '../types/database';

function makeUser(overrides: Partial<Utilisateur>): Utilisateur {
  return {
    id: 'u-1',
    entreprise_id: 'ent-1',
    nom: 'Test',
    prenom: 'User',
    email: 'test@batiprom-dz.com',
    telephone: '0550000000',
    poste: 'Test',
    type: 'CHANTIER',
    role_id: 'role-ct',
    statut: 'ACTIF',
    chantiers_assignes: ['cht-1'],
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...overrides
  };
}

test('Chef de Projet has access to chef-projet and planification modules', () => {
  const cp = makeUser({ role_id: 'role-chef-projet', poste: 'Chef de Projet', type: 'CHANTIER' });
  const navs = getAllowedNavItemsForUser(cp);
  assert.ok(navs.includes('chef-projet'));
  assert.ok(navs.includes('planification'));
  assert.ok(!navs.includes('administration'));
  assert.ok(!navs.includes('comptabilite'));
  assert.equal(isNavAllowedForUser('chef-projet', cp), true);
  assert.equal(isNavAllowedForUser('planification', cp), true);
  assert.equal(isNavAllowedForUser('administration', cp), false);
});

test('Conducteur de Travaux is isolated from Chef de Projet, Planification, and Magasin', () => {
  const ct = makeUser({ role_id: 'role-ct', poste: 'Conducteur de Travaux', type: 'CHANTIER' });
  const navs = getAllowedNavItemsForUser(ct);
  assert.ok(navs.includes('suivi-travaux'));
  assert.ok(navs.includes('pointage'));
  assert.ok(!navs.includes('chef-projet'));
  assert.ok(!navs.includes('planification'));
  assert.ok(!navs.includes('magasin'));
});

test('Magasinier and Metreur have strict modular isolation', () => {
  const mag = makeUser({ role_id: 'role-magasinier', poste: 'Magasinier' });
  assert.deepEqual(getAllowedNavItemsForUser(mag), ['dashboard', 'magasin', 'notifications', 'messagerie']);

  const met = makeUser({ role_id: 'role-metreur', poste: 'Métreur Vérificateur' });
  assert.deepEqual(getAllowedNavItemsForUser(met), ['dashboard', 'metres', 'documents', 'notifications', 'messagerie']);
});

test('API signed session token creates, verifies, and rejects tampered tokens', () => {
  const token = createSignedSessionToken({
    userId: 'u-cp',
    email: 'cp@batiprom-dz.com',
    roleId: 'role-chef-projet',
    type: 'CHANTIER'
  });

  const payload = verifySignedSessionToken(token);
  assert.ok(payload);
  assert.equal(payload?.userId, 'u-cp');
  assert.equal(payload?.roleId, 'role-chef-projet');
  assert.equal(payload?.type, 'CHANTIER');

  const tampered = token.slice(0, -3) + 'xxx';
  assert.equal(verifySignedSessionToken(tampered), null);
});
