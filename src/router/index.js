

import { ref } from 'vue';
import { createRouter, createWebHashHistory, START_LOCATION } from 'vue-router';

import { SITE_CONFIG, DEFAULT_CONFIG, isBrowserRestricted, TRAFFICLOG_CONFIG, isXiaoV2board, AUTH_LAYOUT_CONFIG, NAVIGATION_CONFIG } from '@/utils/baseConfig';

import i18n from '@/i18n';
import { reloadMessages } from '@/i18n';
import { shouldCheckApiAvailability } from '@/utils/apiAvailabilityChecker';

import pageCache from '@/utils/pageCache';



const LandingPage = () => import('@/views/landing/LandingPage.vue');

const CustomLandingPage = () => import('@/views/landing/CustomLandingPage.vue');

const ApiValidation = () => import('@/views/errors/ApiValidation.vue');



const authComponents = {
  center: {
    Login: () => import('@/views/auth/center/Login.vue'),
    Register: () => import('@/views/auth/center/Register.vue'),
    ForgotPassword: () => import('@/views/auth/center/ForgotPassword.vue')
  },
  split: {
    Login: () => import('@/views/auth/split/Login.vue'),
    Register: () => import('@/views/auth/split/Register.vue'),
    ForgotPassword: () => import('@/views/auth/split/ForgotPassword.vue')
  }
};

const getAuthComponent = (componentName) => {

  const layoutType = ['center', 'split'].includes(AUTH_LAYOUT_CONFIG?.layoutType) ? AUTH_LAYOUT_CONFIG.layoutType : 'center';

  return authComponents[layoutType][componentName] || authComponents.center[componentName];

};



const getThirdNavItem = () => {

  return NAVIGATION_CONFIG?.thirdNavItem || 'docs';
};

const getFourthNavItem = () => {
  return NAVIGATION_CONFIG?.fourthNavItem || '';
};



const getActiveNavForRoute = (routeName) => {
  const thirdNavItem = getThirdNavItem();
  const fourthNavItem = getFourthNavItem();

  // 导航项对应的路由名称映射
  const routeMap = {

    docs: 'Docs',

    invite: 'Invite',

    tickets: 'TicketList',

    nodes: 'NodeList',
    customize: 'Customize',

    orders: 'OrderList',

    traffic: 'TrafficLog',

    wallet: 'Deposit',

    profile: 'Profile'
    
  };

  // 路由名称 -> 导航名称 映射（与 SlideTabsNav 中的 item.name 对齐）
  const navNameMap = {
    Docs: 'Docs',
    Invite: 'Invite',
    TicketList: 'Tickets',
    NodeList: 'Nodes',
    Customize: 'Customize',
    OrderList: 'Orders',
    TrafficLog: 'Traffic',
    Deposit: 'Wallet',
    Profile: 'Profile'
  };

  // 如果当前路由匹配第三个导航项，则返回第三项对应的导航名
  const thirdNavRouteName = routeMap[thirdNavItem];
  if (thirdNavRouteName && routeName === thirdNavRouteName) {
    return navNameMap[thirdNavRouteName] || 'More';
  }

  // 如果当前路由匹配第四个导航项（且第四项存在且有效），返回第四项对应的导航名
  const fourthNavRouteName = fourthNavItem ? routeMap[fourthNavItem] : '';
  if (fourthNavRouteName && routeName === fourthNavRouteName) {
    return navNameMap[fourthNavRouteName] || 'More';
  }

  // 其他情况归类为“更多”
  return 'More';
};



const Login = getAuthComponent('Login');

const Register = getAuthComponent('Register');

const ForgotPassword = getAuthComponent('ForgotPassword');

const Dashboard = () => import('@/views/dashboard/Dashboard.vue');

const MainBoard = () => import('@/views/layout/MainBoard.vue');

const Profile = () => import('@/views/profile/UserProfile.vue');

const BrowserRestricted = () => import('@/views/errors/BrowserRestricted.vue');

const NotFound = () => import('@/views/errors/NotFound.vue');

const CustomerService = () => import('@/views/service/CustomerService.vue');



const routes = [

  {

    path: '/',

    redirect: DEFAULT_CONFIG.enableLandingPage ? '/landing' : '/login'

  },

  {

    path: '/api-validation',

    name: 'ApiValidation',

    component: ApiValidation,

    meta: {

      titleKey: 'common.apiChecking',

      requiresAuth: false

    }

  },

  {

    path: '/landing',

    name: 'Landing',

    component: getCustomOrDefaultLandingPage(),

    meta: {

      titleKey: 'landing.mainText',

      requiresAuth: false

    },

    beforeEnter: (to, from, next) => {

      if (!DEFAULT_CONFIG.enableLandingPage) {

        next('/login');

      } else {

        next();

      }

    }

  },

  {

    path: '/login',

    name: 'Login',

    component: Login,

    meta: {

      titleKey: 'common.login',

      requiresAuth: false

    }

  },

  {

    path: '/register',

    name: 'Register',

    component: Register,

    meta: {

      titleKey: 'common.register',

      requiresAuth: false,

      keepAlive: true

    }

  },

  {

    path: '/forgot-password',

    name: 'ForgotPassword',

    component: ForgotPassword,

    meta: {

      titleKey: 'common.forgotPassword',

      requiresAuth: false,

      keepAlive: true

    }

  },

  {

    path: '/browser-restricted',

    name: 'BrowserRestricted',

    component: BrowserRestricted,

    meta: {

      titleKey: 'errors.browserRestricted',

      requiresAuth: false

    }

  },

  {

    path: '/customer-service',

    name: 'CustomerService',

    component: CustomerService,

    meta: {

      titleKey: 'service.title',

      requiresAuth: false 
    }

  },

  {

    path: '/',

    component: MainBoard,

    meta: { 

      requiresAuth: true 

    },

    children: [

      {

        path: 'dashboard',

        name: 'Dashboard',

        component: Dashboard,

        meta: {

          titleKey: 'menu.dashboard',

          requiresAuth: false,

          keepAlive: true

        }

      },

      {

        path: 'shop',

        name: 'Shop',

        component: () => import('@/views/shop/Shop.vue'),

        meta: {

          titleKey: 'menu.shop',

          requiresAuth: false,

          keepAlive: true

        }

      },

      {

        path: 'order-confirm',

        name: 'OrderConfirm',

        component: () => import('@/views/shop/OrderConfirm.vue'),

        meta: {

          titleKey: 'orders.confirmOrder',

          requiresAuth: true,

          activeNav: 'Shop' 
        }

      },

      {

        path: 'payment',

        name: 'Payment',

        component: () => import('@/views/shop/Payment.vue'),

        meta: {

          titleKey: 'orders.payment',

          requiresAuth: true,

          activeNav: 'Shop' 
        }

      },

      {

        path: 'invite',

        name: 'Invite',

        component: () => import('@/views/invite/Invite.vue'),

        meta: {

          titleKey: 'menu.invite',

          requiresAuth: true,

          keepAlive: true,

          get activeNav() { return getActiveNavForRoute('Invite'); }

        }

      },

      {

        path: 'more',

        name: 'More',

        component: () => import('@/views/more/MoreOptions.vue'),

        meta: {

          titleKey: 'menu.more',

          requiresAuth: false

        }

      },

      {

        path: 'docs',

        name: 'Docs',

        component: () => import('@/views/docs/DocsPage.vue'),

        meta: {

          titleKey: 'menu.docs',

          requiresAuth: false,

          get activeNav() { return getActiveNavForRoute('Docs'); } 
        }

      },

      {

        path: 'docs/:id',

        name: 'DocDetail',

        component: () => import('@/views/docs/DocDetail.vue'),

        meta: {

          titleKey: 'more.viewHelp',

          requiresAuth: false,

          get activeNav() { return getActiveNavForRoute('Docs'); } 
        }

      },

      {

        path: 'nodes',

        name: 'NodeList',

        component: () => import('@/views/servers/NodeList.vue'),

        meta: {

          titleKey: 'menu.nodes',

          requiresAuth: false,

          get activeNav() { return getActiveNavForRoute('NodeList'); } 
        }

      },

      {

        path: 'customize',
        name: 'Customize',
        component: () => import('@/views/servers/Customize.vue'),
        meta: {
          titleKey: 'menu.customize',
          requiresAuth: false,
          get activeNav() { return getActiveNavForRoute('Customize'); }
        }
      },

      {
        path: 'orders',

        name: 'OrderList',

        component: () => import('@/views/orders/OrderList.vue'),

        meta: {

          titleKey: 'menu.orders',

          requiresAuth: true,

          get activeNav() { return getActiveNavForRoute('OrderList'); } 
        }

      },

      {

        path: 'tickets',

        name: 'TicketList',

        component: () => import('@/views/ticket/TicketList.vue'),

        meta: {

          titleKey: 'menu.tickets',

          requiresAuth: true,

          get activeNav() { return getActiveNavForRoute('TicketList'); } 
        }

      },

      {

        path: 'mobile/tickets',

        name: 'MobileTickets',

        component: () => import('@/views/ticket/MobileTicketList.vue'),

        meta: {

          titleKey: 'menu.tickets',

          requiresAuth: true,

          get activeNav() { return getActiveNavForRoute('TicketList'); } 
        }

      },

      {

        path: 'profile',

        name: 'Profile',

        component: Profile,

        meta: {

          titleKey: 'menu.profile',

          requiresAuth: true,

          get activeNav() { return getActiveNavForRoute('Profile'); } 
        }

      },

      {

        path: 'trafficlog',

        name: 'TrafficLog',

        component: () => import('@/views/trafficLog/TrafficLog.vue'),

        meta: {

          titleKey: 'menu.traffic',

          requiresAuth: true,

          get activeNav() { return getActiveNavForRoute('TrafficLog'); } 
        },

        beforeEnter: (to, from, next) => {

          if (!TRAFFICLOG_CONFIG.enableTrafficLog) {

            next('/dashboard');

          } else {

            next();

          }

        }

      },

      {

        path: 'wallet/deposit',

        name: 'Deposit',

        component: () => import('@/views/wallet/WalletDeposit.vue'),

        meta: {

          titleKey: 'menu.wallet',

          requiresAuth: true,

          get activeNav() { return getActiveNavForRoute('Deposit'); } 
        },

        beforeEnter: (to, from, next) => {

          if (!isXiaoV2board()) {

            next('/dashboard');

          } else {

            next();

          }

        }

      }

    ]

  },

  {

    path: '/:pathMatch(.*)*',

    name: 'NotFound',

    component: NotFound,

    meta: {

      titleKey: 'errors.notFound',

      requiresAuth: false

    }

  }

];



export const loginPromptOpen = ref(false);
// Carry the guest's edits across an in-app login only. Never persist node credentials.
export const chainLogin = { draft: null };

let initialHash = window.location.hash;
const router = createRouter({

  history: createWebHashHistory(),

  routes,

  scrollBehavior() {
    document.body.scrollTop = 0;
    return { top: 0 };

  }

});



// Vue Router starts listening after the first lazy component resolves. A new
// hash during that interval must win over the original navigation.
router.beforeResolve((to, from) => {
  const hash = window.location.hash;
  if (from !== START_LOCATION || hash === initialHash) return;
  initialHash = hash;
  if (hash.startsWith('#/') && hash.slice(1) !== to.fullPath) return hash.slice(1);
});

router.beforeEach(async (to, from, next) => {

  if (to.name !== 'BrowserRestricted' && isBrowserRestricted()) {

    next({ name: 'BrowserRestricted' });

    return;

  }

  

  if (shouldCheckApiAvailability() && to.name !== 'ApiValidation') {

    const availableUrl = sessionStorage.getItem('ez_api_available_url');

    if (!availableUrl) {

      const apiRedirectQuery = {

        redirect: to.path,

        ...to.query

      };

      next({ 

        name: 'ApiValidation',

        query: apiRedirectQuery

      });

      return;

    }

  }

  

  const token = localStorage.getItem('token');
  if (from.name === 'Login' && chainLogin.draft !== null) {
    if (token && to.name === 'Dashboard') return next({ name: 'Customize', replace: true });
    if (to.name !== 'Customize') chainLogin.draft = null;
  }
  if (to.meta.requiresAuth && !token) {
    if (from.name && from.name !== 'ApiValidation') {
      loginPromptOpen.value = true;
      next(false);
    } else {
      // A direct link needs a public page behind the prompt.
      const shopping = to.name === 'OrderConfirm' || to.name === 'Payment';
      next({ name: shopping ? 'Shop' : 'More', replace: true });
    }
    return;
  }
  loginPromptOpen.value = !token && !!to.redirectedFrom?.meta.requiresAuth;

  const getTitle = () => {

    if (to.meta.titleKey) {

      try {

        const title = i18n.global.t(to.meta.titleKey);

        return `${title} - ${SITE_CONFIG.siteName}`;

      } catch (error) {

        return SITE_CONFIG.siteName;

      }

    }

    return SITE_CONFIG.siteName;

  };

  

  document.title = getTitle();

  

  const loginStatusChanged = 

    (from.meta.requiresAuth && !to.meta.requiresAuth) || 

    (!from.meta.requiresAuth && to.meta.requiresAuth);

  

  if (loginStatusChanged) {

    try {

      await reloadMessages();

    } catch (error) {

    }

  }

  

  if (to.path === '/login' && token) {

    next({ path: '/dashboard' });

  } else {


    

    if (to.meta.keepAlive && to.name) {

      pageCache.addRouteToCache(to.name);

    } else if (to.name && to.meta.keepAlive === false) {

      pageCache.removeRouteFromCache(to.name);

    }

    

    next();

  }

});






function getCustomOrDefaultLandingPage() {

  if (!SITE_CONFIG.customLandingPage) {

    return LandingPage;

  }

  return CustomLandingPage;

}



export default router; 
