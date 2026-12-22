import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import baseConfig from './vite.config.js';

import {randomBytes} from 'node:crypto';
// Isolated preview identity. No account, login or subscription data from production.
const demoEmail='test@example.test';
const demoCode=randomBytes(16).toString('hex');
const sessions=new Map();
// Keep demo subscriptions in the local preview process, isolated by login session.
const chains=new Map();
const day=86400;
const now=()=>Math.floor(Date.now()/1000);
const plan={id:5,name:'Plus 增强',transfer_enable:2000,device_limit:20,month_price:388,currency:'USD',currency_symbol:'$'};
const started=now()-9*day;
const usage=Array.from({length:10},(_,i)=>({record_at:started+i*day,server_rate:1,u:(i%3+1)*2**30,d:(i*7%29+6)*2**30}));
const profile={id:1,email:demoEmail,plan_id:plan.id,created_at:started-60*day,expired_at:started+30*day,
  transfer_enable:plan.transfer_enable*2**30,device_limit:plan.device_limit,alive_ip:2,
  u:usage.reduce((s,v)=>s+v.u,0),d:usage.reduce((s,v)=>s+v.d,0),balance:888,commission_balance:0,
  remind_expire:1,remind_traffic:1,is_admin:false,is_staff:false,banned:0};
const orders=[0,1].map(i=>({id:2-i,trade_no:'PREVIEW000'+(2-i),plan_id:plan.id,plan,period:'month_price',
  status:3,type:i?1:2,total_amount:plan.month_price,currency:'USD',currency_symbol:'$',created_at:started-i*30*day,paid_at:started-i*30*day}));
const demoSubscriptions=['primary','backup','spare'].map(name=>'https://'+name+'.zinc-demo.invalid/preview-subscription');
function previewLogin(email,code){
  function mount(){
    if(!location.hash.startsWith('#/login'))return;
    const form=document.querySelector('form.auth-form');
    if(!form?.querySelector('#password')||!form.querySelector('#email')||form.querySelector('.demo-login'))return;
    const btn=document.createElement('button');
    btn.type='button';btn.className='btn btn-secondary btn-block demo-login';
    btn.style.marginTop='10px';btn.textContent='使用 test 账号登录';
    btn.title='组网预览专用 · 模拟数据';
    btn.onclick=()=>{
      for(const [id,value] of [['email',email],['password',code]]){
        const input=form.querySelector('#'+id);
        input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));
      }
      form.requestSubmit();
    };
    form.append(btn);
  }
  addEventListener('DOMContentLoaded',()=>{
    new MutationObserver(mount).observe(document.body,{subtree:true,childList:true});
    mount();
  });
}
const origin='https://net.zinc.run';
const allowed=new Set(['/api/v1/guest/notice/fetch','/api/v1/guest/plan/fetch','/api/v1/guest/knowledge/fetch','/api/v1/guest/server/fetch']);
function installGuard(server) {
  server.middlewares.use(async (req,res,next) => {
    if (req.url.startsWith('/s/c_')) {
      const chain = [...chains.values()].find(item => item.path === req.url && item.expires > now());
      if (!chain) return res.writeHead(404).end();
      return res.writeHead(200, {'Content-Type':'text/yaml; charset=utf-8','Cache-Control':'private, no-store',
        'Content-Disposition':'attachment; filename="ZINC-NET.yaml"','X-Content-Type-Options':'nosniff'}).end(chain.yaml);
    }
    if (!req.url.startsWith('/api/')) return next();
    res.setHeader('Cache-Control','no-store');
    const error=(code,message)=>res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'}).end(JSON.stringify({message}));
    try {
      let {pathname,search}=new URL(req.url,'http://localhost');
      const json=(data,extra={})=>res.writeHead(200,{'Content-Type':'application/json; charset=utf-8'}).end(JSON.stringify({data,...extra}));
      if(pathname==='/api/v1/guest/auth/login' && req.method==='POST'){
        let body='';
        for await(const bytes of req){body+=bytes;if(body.length>8192)return error(413,'请求过长')}
        const fields=new URLSearchParams(body.startsWith('{') ? JSON.parse(body) : body);
        if(fields.get('email')!==demoEmail||fields.get('password')!==demoCode)return error(422,'组网预览请点击「使用 test 账号登录」');
        for(const [key,expiry] of sessions)if(expiry<=now()){sessions.delete(key);chains.delete(key);}
        if(sessions.size>=512)sessions.delete(sessions.keys().next().value);
        const token='preview-'+randomBytes(24).toString('hex');
        sessions.set(token,now()+7*day);
        return json({token,auth_data:token,is_admin:false});
      }
      if(pathname==='/api/v1/user/chain' && ['GET','POST'].includes(req.method)){
        const auth=req.headers.authorization;
        if(!(sessions.get(auth)>now()))return error(401,'请重新登录预览账号');
        let chain=chains.get(auth);
        if(req.method==='POST'){
          let body='';req.setEncoding('utf8');
          for await(const chunk of req){body+=chunk;if(body.length>1600000)return error(413,'配置过长');}
          const data=new URLSearchParams(body);
          const profile=JSON.parse(data.get('profile')), yaml=data.get('yaml');
          if(!profile?.relays?.length || !yaml?.startsWith('mode: rule'))return error(422,'配置有误');
          chain={path:chain?.path || '/s/c_'+randomBytes(32).toString('hex'),profile,yaml,expires:sessions.get(auth)};
          chains.set(auth,chain);
        }
        return json(chain?{url:chain.path,profile:chain.profile}:{});
      }
      if(req.method!=='GET'&&req.method!=='HEAD')return error(403,'预览账号仅供体验，不会提交修改');
      if(pathname==='/api/v1/passport/google/status'||pathname==='/api/v1/passport/telegram/status')return json({enabled:false});
      if(pathname==='/api/v1/guest/comm/config'||pathname==='/api/v1/g/conf') return json({currency:'USD',currency_symbol:'$',captcha_login_required:0,is_captcha:0,is_recaptcha:0});
      const planId=pathname==='/api/v1/user/plan/fetch' && new URLSearchParams(search).get('id');
      if(pathname.startsWith('/api/v1/user/')){
        if(!(sessions.get(req.headers.authorization)>now()))return error(401,'请重新登录预览账号');
        const action=pathname.slice('/api/v1/user/'.length);
        switch(action){
          case 'checkLogin':return json({is_login:true});
          case 'info':return json(profile);
          case 'server/fetch':return json(['香港 01','美国 03','日本 02','新加坡 01'].map((name,id)=>({
            id: id+1, name, type: id===2?'hysteria2':'vless', rate: 1, is_online: true
          })));
          case 'getSubscribe':return json({...profile,online_devices:2,plan,reset_day:21,subscribe_url:demoSubscriptions[0],subscribe_urls:demoSubscriptions});
          case 'getStat':return json([0,0,0]);
          case 'getActiveSession':return json([{id:1,ua:req.headers['user-agent'],ip:'192.0.2.1',login_at:now()}]);
          case 'notice/fetch':pathname='/api/v1/guest/notice/fetch';break;
          case 'ticket/fetch': {
            const id=new URLSearchParams(search).get('id');
            const ticket={id:1001,subject:'换了手机，怎么导入订阅？',level:0,status:0,reply_status:1,created_at:started+8*day,updated_at:started+8*day+420};
            if(id===null)return json([ticket],{total:1});
            if(id!==String(ticket.id))return json(null);
            return json({...ticket,message:[
              {id:1,is_me:true,created_at:ticket.created_at,message:'你好，我刚换了手机，之前的方案还在有效期内，需要重新购买吗？'},
              {id:2,is_me:false,created_at:ticket.created_at+120,message:'不用重新购买。请在新手机上登录原账号，打开首页的「导入订阅」，选择手机系统和已安装的客户端。'},
              {id:3,is_me:true,created_at:ticket.created_at+360,message:'我用的客户端不在列表里，也可以导入吗？'},
              {id:4,is_me:false,created_at:ticket.updated_at,message:'可以。点「复制链接」，再到客户端里选择从剪贴板导入。订阅链接仅供自己使用，请勿转发。'}
            ]});
          }
          case 'invite/details':return json([],{total:0});
          case 'stat/getTrafficLog':return json(usage);
          case 'order/fetch':return json(orders);
          case 'order/detail':return json(orders.find(row=>row.trade_no===new URLSearchParams(search).get('trade_no'))??null);
          case 'invite/fetch':return json({codes:[{id:1,code:'PREVIEW',created_at:started,status:0}],stat:[0,0,0,0,0]});
          case 'google/status':case 'telegram/binding':return json({enabled:false,bound:false});
          case 'server/machine': {
            const id=Number(new URLSearchParams(search).get('node_id'));
            if(!Number.isSafeInteger(id)||id<=0)return json(null);
            const today=new Date(Date.now()+8*3600000);
            const next=new Date(Date.UTC(today.getUTCFullYear(),today.getUTCMonth()+1,1));
            return json({machine:{id,name:'演示服务器',is_active:true,last_seen_at:now(),
              traffic_quota:{used_bytes:368*2**30,limit_bytes:1024*2**30,status:null,
                next_reset_date:id===2?null:next.toISOString().slice(0,10)}},history:[]});
          }
          case 'comm/config':return json({currency:'USD',currency_symbol:'$',commission_rate:0});
          case 'plan/fetch':case 'knowledge/fetch':pathname='/api/v1/guest/'+action;break;
          default:return error(403,'预览未开放此功能');
        }
      }
      if(!allowed.has(pathname)||req.method!=='GET')return error(403,'只读预览，仅展示公开信息');
      const r=await fetch(origin+pathname+search,{redirect:'error',signal:AbortSignal.timeout(9000),headers:{accept:'application/json'}});
      const data=await r.json();
      if(planId && Array.isArray(data.data)){
        const match=data.data.find(item=>String(item.id)===planId);
        if(!match)return error(404,'方案不存在');
        data.data=match;
      }

      return res.writeHead(r.status,{'Content-Type':'application/json; charset=utf-8'}).end(JSON.stringify(data));
    } catch { return error(502, '预览数据加载失败'); }
  });
}

export default context => {
  const config = baseConfig(context);
  const names = {};
  function exampleGroup(alias, prefix, regions, kind='manual') {
    const lines = regions.map((region, i) => {
      const host = prefix + (i+1) + '.zinc-demo.invalid';
      names[host] = region;
      return 'socks5://' + host + (kind === 'warp' ? ':40000' : ':1080');
    });
    return {kind, alias, text:lines.join('\n')};
  }
  config.define['import.meta.env.CHAIN_EXAMPLES'] = JSON.stringify({
    relays: [
      exampleGroup('自建机场', 'own', ['香港 01','日本 01','新加坡 01']),
      exampleGroup('外部机场', 'other', ['新加坡 02','香港 02','台湾 01'])
    ],
    exits: [
      exampleGroup('住宅代理', 'home', ['美国 01','美国 02','英国 01']),
      exampleGroup('Cloudflare WARP', 'warp', ['WARP 01','WARP 02','WARP 03'], 'warp')
    ]
  });
  config.define['import.meta.env.CHAIN_NODE_NAMES'] = JSON.stringify(names);
  config.plugins.unshift({
    name: 'read-only-theme-preview',
    configureServer: installGuard,
    configurePreviewServer(server) {
      installGuard(server);
      const html = readFileSync(join(server.config.build.outDir, 'index.html'), 'utf8')
        .replace('%VUE_APP_TITLE%', 'ZINC NET')
        .replace('<head>', '<head><script>window.XBOARD_APP_NAME="ZINC NET";('+previewLogin.toString()+')('+JSON.stringify(demoEmail)+','+JSON.stringify(demoCode)+');</script>');
      server.middlewares.use((req, res, next) => {
        const path = req.url.split('?')[0];
        if (/^\/theme\/Xboard\/static\/[\w.-]+-[\w-]{8}\.(?:js|css|woff2|webp|svg)$/.test(path)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
        if (path !== '/') return next();
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(html);
      });
    }
  });
  delete config.server.proxy;
  config.server.host = '127.0.0.1';
  config.server.strictPort = true;
  config.preview = {
    host: '127.0.0.1', strictPort: true, cors: false
  };
  return config;
};
