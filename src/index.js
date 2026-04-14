import { router } from './_core/router.js'
import { handleCORS } from './_core/cors.js'
import { checkLimits } from './_core/limits.js'

export default {
  async fetch(request, env, ctx) {
    if (request.method === 'OPTIONS') {
      return handleCORS(request, env)
    }

    const limitCheck = await checkLimits(env)
    if (limitCheck) return limitCheck

    return router(request, env, ctx)
  },

  async scheduled(event, env, ctx) {
    const { runCron } = await import('./_core/cron.js')
    await runCron(event.cron, env)
  }
}