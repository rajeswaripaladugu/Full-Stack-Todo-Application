import { factories } from '@strapi/strapi';

/**
 * Todo controller
 * Uses Strapi's core factory — provides find, findOne, create, update, delete
 * out of the box without writing any custom logic.
 */
export default factories.createCoreController('api::todo.todo');
