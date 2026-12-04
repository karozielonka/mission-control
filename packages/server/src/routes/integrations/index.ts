import type { FastifyPluginCallback } from 'fastify';
import { linearRoutes } from './linear.js';
import { githubRoutes } from './github.js';

export const integrationsRoutes: FastifyPluginCallback = (fastify, _opts, done) => {
  fastify.register(linearRoutes);
  fastify.register(githubRoutes);
  done();
};
