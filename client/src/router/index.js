import { ElMessage } from 'element-plus/es/components/message/index';
import { createRouter, createWebHistory } from 'vue-router';

import { ROLES } from '../constants/roles';
import { useUserStore } from '../stores/user';

const LoginView = () => import('../views/LoginView.vue');
const RegisterView = () => import('../views/RegisterView.vue');
const MainLayout = () => import('../layouts/MainLayout.vue');
const HomeView = () => import('../views/HomeView.vue');

const AnimalListView = () => import('../views/AnimalListView.vue');
const ReportAuditView = () => import('../views/ReportAuditView.vue');
const RescueTrackView = () => import('../views/RescueTrackView.vue');
const AdoptionView = () => import('../views/AdoptionView.vue');
const ActivityView = () => import('../views/ActivityView.vue');
const StatisticsView = () => import('../views/StatisticsView.vue');
const UserRoleView = () => import('../views/UserRoleView.vue');
const ReleaseManagementView = () => import('../views/ReleaseManagementView.vue');
const adminOnly = [ROLES.ADMIN];

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: LoginView,
      meta: { title: '\u767b\u5f55', guestOnly: true }
    },
    {
      path: '/register',
      name: 'register',
      component: RegisterView,
      meta: { title: '\u6ce8\u518c', guestOnly: true }
    },
    {
      path: '/',
      component: MainLayout,
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          name: 'home',
          component: HomeView,
          meta: { title: '\u5de5\u4f5c\u53f0' }
        },
        {
          path: 'animals',
          name: 'animals',
          component: AnimalListView,
          meta: { title: '\u52a8\u7269\u6863\u6848' }
        },
        {
          path: 'reports',
          name: 'reports',
          component: ReportAuditView,
          meta: { title: '\u4e0a\u62a5\u4e0e\u5ba1\u6838' }
        },
        {
          path: 'rescues',
          name: 'rescues',
          component: RescueTrackView,
          meta: { title: '\u6551\u52a9\u8ffd\u8e2a' }
        },
        {
          path: 'adoptions',
          name: 'adoptions',
          component: AdoptionView,
          meta: { title: '\u9886\u517b\u4e0e\u5339\u914d' }
        },
        {
          path: 'activities',
          name: 'activities',
          component: ActivityView,
          meta: { title: '\u5fd7\u613f\u4e0e\u7269\u8d44' }
        },
        {
          path: 'admin/audits',
          name: 'admin-audits',
          component: ReportAuditView,
          meta: { title: '\u5ba1\u6838\u7ba1\u7406', roles: adminOnly }
        },
        {
          path: 'statistics',
          name: 'statistics',
          component: StatisticsView,
          meta: { title: '\u6570\u636e\u7edf\u8ba1', roles: adminOnly }
        },
        {
          path: 'admin/users',
          name: 'admin-users',
          component: UserRoleView,
          meta: { title: '\u89d2\u8272\u7ba1\u7406', roles: adminOnly }
        },
        {
          path: 'admin/releases',
          name: 'admin-releases',
          component: ReleaseManagementView,
          meta: { title: '\u653e\u5f52\u7ba1\u7406', roles: adminOnly }
        },
        {
          path: 'admin/follow-ups',
          name: 'admin-follow-ups',
          component: AdoptionView,
          meta: { title: '\u56de\u8bbf\u7ba1\u7406', roles: adminOnly }
        }
      ]
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/'
    }
  ]
});

router.beforeEach(async (to) => {
  const userStore = useUserStore();

  if (userStore.isLoggedIn && !userStore.user) {
    try {
      await userStore.fetchCurrentUser();
    } catch (error) {
      userStore.clearAuth();
      return { name: 'login', query: { redirect: to.fullPath } };
    }
  }

  if (to.meta.requiresAuth && !userStore.isLoggedIn) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }

  if (to.meta.guestOnly && userStore.isLoggedIn) {
    return { name: 'home' };
  }

  if (to.meta.roles && !to.meta.roles.includes(userStore.role)) {
    ElMessage.error('\u6743\u9650\u4e0d\u8db3');
    return { name: 'home' };
  }

  return true;
});

router.afterEach((to) => {
  document.title = to.meta.title
    ? `${to.meta.title} | Warm Paw`
    : 'Warm Paw';
});

export default router;