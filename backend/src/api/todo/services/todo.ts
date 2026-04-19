import { factories } from '@strapi/strapi';

/**
 * Todo service
 * Uses Strapi's core factory — provides all database operations automatically.
 */
export default factories.createCoreService('api::todo.todo');
