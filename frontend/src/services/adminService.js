// Administrator API calls. List calls take { page, limit, sortBy, order, q } and return { data, pagination, sort }.
import { api } from './api.js';

export const listAdmin = (what, params) => api('/api/admin/' + what, { query: params });
