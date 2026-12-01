import { createRouter, createWebHistory } from 'vue-router';

import HomeView from '../views/HomeView.vue';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
      meta: { title: '\u9996\u9875' }
    }
  ]
});

router.afterEach((to) => {
  document.title = to.meta.title
    ? `${to.meta.title} | Warm Paw`
    : 'Warm Paw';
});

export default router;