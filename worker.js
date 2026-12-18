// Điểm vào của Worker: /api/* chạy mã trong functions/api, còn lại là tệp tĩnh trong public/.
import * as api from './functions/api/[[route]].js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    const h = { POST: api.onRequestPost, GET: api.onRequestGet, PUT: api.onRequestPut }[request.method];
    if (!h) return new Response(JSON.stringify({ loi: 'Phương thức không được hỗ trợ' }), { status: 405, headers: { 'Content-Type': 'application/json' } });
    return h({ request, env, params: { route: url.pathname.slice(5).split('/').filter(Boolean) } });
  },
};
