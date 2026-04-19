import { factories } from '@strapi/strapi';

/**
 * Todo router
 * Uses Strapi's core factory — auto-registers all REST routes:
 *   GET    /api/todos
 *   GET    /api/todos/:id
 *   POST   /api/todos
 *   PUT    /api/todos/:id
 *   DELETE /api/todos/:id
 */
export default factories.createCoreRouter('api::todo.todo');
