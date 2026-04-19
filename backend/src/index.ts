import type { Core } from '@strapi/strapi';

export default {
  /**
   * register() runs before the application initialises.
   * Nothing needed here for this project.
   */
  register(/* { strapi }: { strapi: Core.Strapi } */) {},

  /**
   * bootstrap() runs after all plugins are loaded, right before the server starts.
   *
   * Here we automatically grant the "Authenticated" role full CRUD access to the
   * Todo API so you don't have to click through the Strapi admin UI manually.
   *
   * Permissions set:
   *   api::todo.todo.find
   *   api::todo.todo.findOne
   *   api::todo.todo.create
   *   api::todo.todo.update
   *   api::todo.todo.delete
   */
  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    // ── 1. Find the "Authenticated" role ────────────────────────────────────
    const authenticatedRole = await strapi
      .query('plugin::users-permissions.role')
      .findOne({ where: { type: 'authenticated' } });

    if (!authenticatedRole) {
      strapi.log.warn('[bootstrap] Could not find "authenticated" role — skipping permission seeding.');
      return;
    }

    // ── 2. The Todo actions we want to enable ────────────────────────────────
    const requiredActions = [
      'api::todo.todo.find',
      'api::todo.todo.findOne',
      'api::todo.todo.create',
      'api::todo.todo.update',
      'api::todo.todo.delete',
    ];

    // ── 3. Fetch existing permissions for this role ──────────────────────────
    const existingPermissions = await strapi
      .query('plugin::users-permissions.permission')
      .findMany({ where: { role: authenticatedRole.id } });

    const existingActions = new Set(existingPermissions.map((p: any) => p.action));

    // ── 4. Create or enable each required permission ─────────────────────────
    for (const action of requiredActions) {
      if (existingActions.has(action)) {
        // Permission row exists — make sure it's enabled
        const perm = existingPermissions.find((p: any) => p.action === action);
        if (perm && !perm.enabled) {
          await strapi
            .query('plugin::users-permissions.permission')
            .update({ where: { id: perm.id }, data: { enabled: true } });
          strapi.log.info(`[bootstrap] Enabled permission: ${action}`);
        }
      } else {
        // Permission row doesn't exist — create it
        await strapi.query('plugin::users-permissions.permission').create({
          data: {
            action,
            role: authenticatedRole.id,
            enabled: true,
          },
        });
        strapi.log.info(`[bootstrap] Created permission: ${action}`);
      }
    }

    strapi.log.info('[bootstrap] ✅ Todo permissions configured for Authenticated role.');
  },
};
