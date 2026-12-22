import request from './request';





export function fetchSubscribedNodes() {
  if (!localStorage.getItem('token')) return Promise.resolve({ data: null });
  return request({ url: '/user/server/fetch', method: 'get' });
}

export function fetchChain() {
  if (!localStorage.getItem('token')) return Promise.resolve({ data: null });
  return request({ url: '/user/chain', method: 'get' });
}

export function saveChain(profile, yaml) {
  return request({ url: '/user/chain', method: 'post', data: { profile, yaml } });
}

export function fetchServerNodes() {
  return request({
    url: '/guest/server/fetch',
    method: 'get',
    params: {
      _t: Date.now()
    }
  }).then(response => {
    if (typeof response === 'object') {

      return response;

    }

    

    throw new Error('Invalid response format');

  }).catch(error => {

    console.error('Error fetching server nodes:', error);

    throw error;
  });
}

export function fetchNodeMachine(nodeId, options = {}) {
  if (!localStorage.getItem('token')) return Promise.resolve({ data: null });
  return request({
    url: '/user/server/machine',
    method: 'get',
    signal: options.signal,
    params: {
      node_id: nodeId,
      history_limit: options.historyLimit || 60,
      range_hours: options.rangeHours || 24,
      _t: Date.now()
    }
  }).then(response => {
    if (typeof response === 'object') {
      return response;
    }

    throw new Error('Invalid response format');
  }).catch(error => {
    console.error('Error fetching node machine:', error);
    throw error;
  });
}
