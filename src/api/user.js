

import request from './request';
import { isXboard } from '@/utils/baseConfig';





export function getUserInfo() {

    return request({

        url: '/user/info',

        method: 'get'

    });

}





export function getIpLocationInfo() {

    return request({

        url: 'https://myip.ipip.net/json',

        method: 'get',

        baseURL: ''
    });

}





export function redeemGiftCard(giftcard) {
    if (isXboard()) {
        return request({ url: '/user/gift-card/redeem', method: 'post', data: { code: giftcard.trim() } });
    }

    return request({

        url: '/user/redeemgiftcard',

        method: 'post',

        data: { giftcard }

    });

}





export function changePassword(data) {

    return request({

        url: '/user/changePassword',

        method: 'post',

        data

    });

}





export function resetSecurity() {

    return request({

        url: '/user/resetSecurity',

        method: 'get'

    });

}





export function updateRemindSettings(data) {

    return request({

        url: '/user/update',

        method: 'post',

        data

    });

}





export function getActiveSession() {

    return request({

        url: '/user/getActiveSession',

        method: 'get'

    });

}





export function getCommConfig() {

    return request({

        url: '/user/comm/config',

        method: 'get'

    });

}





export function createTelegramSubscriptionLink() {
    return request({ url: '/user/telegram/subscription-link', method: 'post' });
}

export function getTelegramBinding() {
    return request({ url: '/user/telegram/binding', method: 'get' });
}





export function getUserSubscribe() {

    return request({

        url: '/user/getSubscribe',

        method: 'get'

    });

}
