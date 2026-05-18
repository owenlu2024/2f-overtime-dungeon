const K={
  users:'oq_v7_users',
  current:'oq_v7_current',
  records:'oq_v7_records',
  view:'oq_v7_view'
}
const roles=[
  {key:'hero',name:'勇者',skin:'#ffd4a7',hair:'#111318',cloth:'#2b74d1',accent:'#df4c39'},
  {key:'princess',name:'公主',skin:'#ffd7b2',hair:'#f0c85b',cloth:'#e36eb0',accent:'#ffd85c'},
  {key:'hunter',name:'猎人',skin:'#f2c493',hair:'#5f3d24',cloth:'#2f9b52',accent:'#8a5127'},
  {key:'goblin',name:'哥布林',skin:'#86c54d',hair:'#2e612f',cloth:'#67c84f',accent:'#8a5127'},
  {key:'demon',name:'大魔王',skin:'#c35b5c',hair:'#1a121c',cloth:'#7d2ed1',accent:'#df4c39'},
  {key:'rogue',name:'盗贼',skin:'#ecc29a',hair:'#111',cloth:'#3d4258',accent:'#614bd2'},
  {key:'elf',name:'精灵',skin:'#ffd7af',hair:'#d8e36b',cloth:'#3cb86d',accent:'#ffd85c'},
  {key:'dwarf',name:'矮人',skin:'#f0c495',hair:'#b65c2b',cloth:'#4b74a9',accent:'#d89b43',beard:'#d38435'}
]
const types=['设计','渲染','修改','会议','其他']
let page='login'
let selectedRole=roles[0]
let selectedType='设计'
let currentMonth=new Date()
let confirmAction=null

function $(id){return document.getElementById(id)}
function get(key,fallback){try{const x=localStorage.getItem(key);return x?JSON.parse(x):fallback}catch{return fallback}}
function set(key,val){localStorage.setItem(key,JSON.stringify(val))}
function uid(prefix){return prefix+'_'+Date.now()+'_'+Math.random().toString(16).slice(2)}
function pad(n){return String(n).padStart(2,'0')}
function fmt(d){return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`}
function cnDate(d){return `${d.getFullYear()}年${d.getMonth()+1}月${d.getDate()}日`}
function week(d){return ['周日','周一','周二','周三','周四','周五','周六'][d.getDay()]}
function esc(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')}

function users(){return get(K.users,[])}
function currentUser(){const id=localStorage.getItem(K.current);return users().find(u=>u.id===id)}
function saveUsers(list){set(K.users,list)}
function ensureAdminAccount(){
  const adminName='owenlu'
  const adminPassword='110110'
  let list=users()
  let admin=list.find(u=>u.username===adminName)
  if(admin){
    let changed=false
    if(admin.password!==adminPassword){admin.password=adminPassword;changed=true}
    if(!admin.isAdmin){admin.isAdmin=true;changed=true}
    if(!admin.role){admin.role='管理员';changed=true}
    if(!admin.roleKey){admin.roleKey='demon';changed=true}
    if(changed)saveUsers(list)
  }else{
    list.push({
      id:'admin_owenlu',
      username:adminName,
      password:adminPassword,
      role:'管理员',
      roleKey:'demon',
      isAdmin:true,
      createdAt:new Date().toISOString()
    })
    saveUsers(list)
  }
}
function isAdminUser(u=currentUser()){return !!(u&&u.isAdmin)}
function visibleUsers(){
  return users().filter(u=>!u.isAdmin)
}
const levelTitles=[
  {level:1,min:0,max:49,title:'摸鱼见习生'},
  {level:2,min:50,max:99,title:'工位巡逻员'},
  {level:3,min:100,max:199,title:'咖啡续命师'},
  {level:4,min:200,max:399,title:'表格搬砖侠'},
  {level:5,min:400,max:599,title:'键盘小怪兽'},
  {level:6,min:600,max:899,title:'会议幸存者'},
  {level:7,min:900,max:1199,title:'需求驯兽师'},
  {level:8,min:1200,max:1599,title:'深夜副本王'},
  {level:9,min:1600,max:1999,title:'方案爆改侠'},
  {level:10,min:2000,max:2499,title:'甲方终结者'},
  {level:11,min:2500,max:3199,title:'通宵守门人'},
  {level:12,min:3200,max:Infinity,title:'加班大魔王'}
]
function titleFromExp(exp){
  const value=Math.max(0,Number(exp||0))
  const found=levelTitles.find(item=>value>=item.min&&value<=item.max)
  return found?found.title:'加班大魔王'
}
function levelFromExp(exp){
  const value=Math.max(0,Number(exp||0))
  const found=levelTitles.find(item=>value>=item.min&&value<=item.max)
  return found?found.level:12
}
function levelProgress(exp){
  const value=Math.max(0,Number(exp||0))
  const found=levelTitles.find(item=>value>=item.min&&value<=item.max) || levelTitles[levelTitles.length-1]
  if(found.max===Infinity)return 100
  const span=found.max-found.min+1
  return Math.max(0,Math.min(100,Math.round(((value-found.min)/span)*100)))
}
function nextLevelExp(exp){
  const value=Math.max(0,Number(exp||0))
  const found=levelTitles.find(item=>value>=item.min&&value<=item.max)
  if(!found || found.max===Infinity)return null
  return found.max+1
}
function allUserRecords(userId){return allRecords().filter(r=>r.userId===userId)}
function userTotalInMode(userId,mode,base=new Date()){
  const rs=allUserRecords(userId)
  if(mode==='day')return sum(rs.filter(r=>r.date===fmt(base)))
  if(mode==='week')return sum(rs.filter(r=>sameWeek(r.date,base)))
  if(mode==='month')return sum(rs.filter(r=>{const d=new Date(r.date);return d.getFullYear()===base.getFullYear()&&d.getMonth()===base.getMonth()}))
  if(mode==='year')return sum(rs.filter(r=>new Date(r.date).getFullYear()===base.getFullYear()))
  return sum(rs)
}

function rect(x,y,w,h,c){return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`}
function sprite(roleKey){
  const r=roles.find(v=>v.key===roleKey)||roles[0]
  const skin=r.skin, hair=r.hair, cloth=r.cloth, accent=r.accent, beard=r.beard||null
  const parts=[]
  // accessory / weapon
  if(roleKey==='hero'){
    parts.push(rect(9,51,5,26,'#d7e0ea'),rect(14,45,7,8,'#d7e0ea'),rect(62,49,10,16,accent))
  }else if(roleKey==='princess'){
    parts.push(rect(34,8,20,8,accent),rect(38,4,4,4,'#fff1a0'),rect(48,4,4,4,'#fff1a0'))
  }else if(roleKey==='hunter'){
    parts.push(rect(6,42,5,30,'#d7e0ea'),rect(11,36,5,6,'#d7e0ea'),rect(12,70,5,7,'#d7e0ea'))
  }else if(roleKey==='goblin'){
    parts.push(rect(10,52,8,22,'#d7e0ea'))
  }else if(roleKey==='demon'){
    parts.push(rect(18,12,9,10,accent),rect(61,12,9,10,accent))
  }else if(roleKey==='rogue'){
    parts.push(rect(3,55,6,22,'#d7e0ea'),rect(9,49,5,8,'#d7e0ea'))
  }else if(roleKey==='elf'){
    parts.push(rect(7,50,5,28,'#d7e0ea'),rect(12,44,6,8,'#d7e0ea'))
  }else if(roleKey==='dwarf'){
    parts.push(rect(70,46,9,22,'#d7e0ea'),rect(64,48,20,8,accent))
  }

  // legs
  parts.push(rect(31,66,10,12,'#191c24'),rect(48,66,10,12,'#191c24'))
  // body
  if(roleKey==='princess'){
    parts.push(rect(22,50,44,24,cloth),rect(18,70,52,8,cloth))
  }else{
    parts.push(rect(28,48,32,22,cloth),rect(24,56,8,14,cloth),rect(58,56,8,14,cloth))
  }
  parts.push(rect(25,50,38,6,accent),rect(30,66,30,5,'#2a1c13'))
  // neck/face
  parts.push(rect(39,41,12,8,skin),rect(28,22,32,24,skin),rect(32,18,24,8,skin))
  if(roleKey==='elf'||roleKey==='goblin'){parts.push(rect(20,28,8,8,skin),rect(60,28,8,8,skin))}
  // hair/head
  if(roleKey==='princess'){
    parts.push(rect(26,18,36,8,hair),rect(22,24,10,24,hair),rect(58,24,10,24,hair))
  }else if(roleKey==='hunter'){
    parts.push(rect(23,16,40,9,'#654124'),rect(18,22,50,7,'#735028'),rect(28,28,34,7,hair),rect(24,34,8,10,hair))
  }else if(roleKey==='goblin'){
    parts.push(rect(25,16,38,8,hair),rect(20,22,10,8,hair),rect(58,22,10,8,hair))
  }else if(roleKey==='demon'){
    parts.push(rect(26,18,36,10,hair),rect(22,26,10,14,hair),rect(56,26,10,14,hair))
  }else if(roleKey==='dwarf'){
    parts.push(rect(24,16,40,9,hair),rect(24,24,10,16,hair),rect(56,24,10,16,hair))
  }else{
    parts.push(rect(26,16,36,10,hair),rect(22,24,10,16,hair),rect(54,22,10,10,hair))
  }
  if(beard){parts.push(rect(30,38,28,14,beard),rect(34,52,20,8,beard))}
  // eyes / mouth
  parts.push(rect(34,31,4,5,'#101010'),rect(50,31,4,5,'#101010'),rect(41,40,8,3,'#9b5548'))
  return `<svg class="pixel-sprite" viewBox="0 0 88 88" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">${parts.join('')}</svg>`
}

function showToast(msg){
  const t=$('toast');t.textContent=msg;t.classList.add('show')
  clearTimeout(window.__toastTimer)
  window.__toastTimer=setTimeout(()=>t.classList.remove('show'),1400)
}
function askConfirm(title,message,fn){
  $('confirmTitle').textContent=title
  $('confirmMessage').textContent=message
  confirmAction=fn
  $('confirmMask').classList.add('show')
}
function closeConfirm(){confirmAction=null;$('confirmMask').classList.remove('show')}
function confirmYes(){const fn=confirmAction;closeConfirm();if(typeof fn==='function')fn()}

function boot(){
  ensureAdminAccount()
  renderTypeGrid()
  if(currentUser())page='home'
  render()
  $('fStart').addEventListener('input',updateDurationPreview)
  $('fEnd').addEventListener('input',updateDurationPreview)
  document.querySelectorAll('#nav button').forEach(btn=>{
    btn.addEventListener('click',()=>{page=btn.dataset.page;render()})
  })
}
function render(){
  const u=currentUser()
  $('nav').classList.toggle('hidden',!u)
  document.querySelectorAll('#nav button').forEach(btn=>btn.classList.toggle('active',btn.dataset.page===page))
  if(!u){page==='register'?renderRegister():renderLogin();return}
  if(page==='home')renderHome()
  if(page==='calendar')renderCalendar()
  if(page==='stats')renderStats()
  if(page==='leaderboard')renderLeaderboard()
  if(page==='profile')renderProfile()
}

function renderLogin(){
  $('main').innerHTML=`
    <section class="panel auth">
      <h1>开始冒险</h1>
      <p class="muted">登录角色，进入你的加班副本。</p>
      <label>用户名</label>
      <input id="loginName" placeholder="请输入用户名">
      <label>密码</label>
      <input id="loginPass" type="password" placeholder="请输入密码">
      <p class="error" id="loginError"></p>
      <button class="btn full" onclick="login()">开始冒险</button>
      <button class="btn gray full" onclick="page='register';render()">创建角色 / 注册</button>
    </section>
  `
}
function avatarGridHtml(){
  return roles.map((r,i)=>`
    <button class="avatar-card ${selectedRole.key===r.key?'active':''}" onclick="pickRole(${i})">
      <div class="portrait-wrap">${sprite(r.key)}</div>
      <small>${r.name}</small>
    </button>
  `).join('')
}
function pickRole(index){selectedRole=roles[index];const box=$('avatarGrid');if(box)box.innerHTML=avatarGridHtml()}
function renderRegister(){
  $('main').innerHTML=`
    <section class="panel auth">
      <h1>创建角色</h1>
      <p class="muted">注册时选择真正的 8bit 像素角色头像。</p>
      <label>用户名</label>
      <input id="regName" placeholder="例如：设计部勇者">
      <label>密码</label>
      <input id="regPass" type="password" placeholder="设置密码">
      <label>确认密码</label>
      <input id="regConfirm" type="password" placeholder="再次输入密码">
      <label>选择像素头像</label>
      <div class="avatars" id="avatarGrid">${avatarGridHtml()}</div>
      <p class="error" id="regError"></p>
      <button class="btn full" onclick="register()">创建角色</button>
      <button class="btn gray full" onclick="page='login';render()">返回登录</button>
    </section>
  `
}
function login(){
  const name=$('loginName').value.trim()
  const pass=$('loginPass').value
  const user=users().find(u=>u.username===name&&u.password===pass)
  if(!user){$('loginError').textContent='账号或密码错误';return}
  localStorage.setItem(K.current,user.id)
  page='home';render()
}
function register(){
  const name=$('regName').value.trim(), pass=$('regPass').value, confirm=$('regConfirm').value
  if(!name){$('regError').textContent='请输入用户名';return}
  if(!pass){$('regError').textContent='请输入密码';return}
  if(pass!==confirm){$('regError').textContent='两次密码不一致';return}
  if(users().some(u=>u.username===name)){$('regError').textContent='用户名已存在';return}
  const user={id:uid('user'),username:name,password:pass,role:selectedRole.name,roleKey:selectedRole.key,createdAt:new Date().toISOString(),expOverride:null}
  set(K.users,[...users(),user]);localStorage.setItem(K.current,user.id);seed(user.id);page='home';render()
}
function createDemo(){
  let user=users().find(u=>u.username==='设计部勇者')
  if(!user){
    user={id:uid('user'),username:'设计部勇者',password:'123456',role:'勇者',roleKey:'hero',createdAt:new Date().toISOString()}
    set(K.users,[...users(),user]);seed(user.id);seedDemoTeam()
  }
  seedDemoTeam()
  localStorage.setItem(K.current,user.id);page='home';render()
}
function seed(userId){
  const now=new Date(), next=allRecords()
  const samples=[
    [0,'18:30','21:00','设计','产品方案修改'],
    [-2,'20:00','23:30','修改','临时调整'],
    [-3,'18:00','20:30','会议','客户会议'],
    [-5,'19:30','22:30','渲染','场景图渲染'],
    [-10,'20:00','22:00','设计','页面视觉优化'],
    [-37,'18:30','21:30','设计','年度项目复盘'],
    [-75,'19:00','23:00','其他','资料整理']
  ]
  samples.forEach(item=>{
    const d=new Date(now);d.setDate(now.getDate()+item[0])
    next.push({
      id:uid('rec'),userId,
      date:fmt(d),startTime:item[1],endTime:item[2],duration:duration(item[1],item[2]),
      type:item[3],remark:item[4],createdAt:new Date().toISOString()
    })
  })
  set(K.records,next)
}
function seedDemoTeam(){
  const currentUsers=users()
  const specs=[
    ['产品公主','princess','公主', [[0,'18:00','20:00','设计','包装优化'],[-1,'19:00','22:00','会议','供应商会议'],[-6,'18:30','21:30','修改','视觉调整'],[-20,'19:30','22:30','设计','详情页设计'],[-52,'20:00','23:30','设计','年度大促视觉']]],
    ['猎人小周','hunter','猎人', [[0,'19:00','22:30','渲染','批量渲染'],[-2,'18:30','20:30','其他','资料整理'],[-8,'20:00','23:00','渲染','视频输出'],[-33,'18:30','22:00','设计','方案推演']]],
    ['哥布林阿强','goblin','哥布林', [[-1,'20:00','23:30','修改','紧急改图'],[-3,'19:00','21:00','会议','内部评审'],[-12,'18:30','22:30','其他','测试记录'],[-60,'19:00','23:00','修改','老项目返工']]],
    ['大魔王Boss','demon','大魔王', [[0,'18:00','23:30','会议','项目复盘'],[-4,'20:00','23:30','设计','方案定稿'],[-15,'19:00','23:00','会议','客户沟通'],[-45,'18:00','22:00','其他','年度规划']]]
  ]
  let us=users(), rs=allRecords(), changed=false
  const now=new Date()
  specs.forEach(([name,key,role,items])=>{
    let u=us.find(x=>x.username===name)
    if(!u){u={id:uid('user'),username:name,password:'123456',role,roleKey:key,createdAt:new Date().toISOString()};us.push(u);changed=true}
    if(!rs.some(r=>r.userId===u.id)){
      items.forEach(it=>{const d=new Date(now);d.setDate(now.getDate()+it[0]);rs.push({id:uid('rec'),userId:u.id,date:fmt(d),startTime:it[1],endTime:it[2],duration:duration(it[1],it[2]),type:it[3],remark:it[4],createdAt:new Date().toISOString()})})
      changed=true
    }
  })
  if(changed){set(K.users,us);set(K.records,rs)}
}

function statCard(label,iconClass,value,cls=''){
  return `
    <section class="stat ${cls}">
      <span class="label">${label}</span>
      <i class="stat-icon ${iconClass}"></i>
      <span class="value">${value}<small>h</small></span>
      <span class="exp">EXP +${Math.round(value*10)}</span>
    </section>
  `
}
function recordList(list){
  if(!list.length)return `<div class="empty">暂无加班记录</div>`
  return `<div class="record-list">${list.map(r=>`
    <div class="record">
      <div>
        <div class="time-line"><span class="clock-dot"></span>${r.startTime}-${r.endTime}</div>
        <div class="record-note">${esc(r.type)} · ${esc(r.remark||'无备注')}</div>
      </div>
      <div class="record-side">
        <div class="hours">${r.duration}h</div>
        <div class="action-row">
          <button class="btn small" onclick="openSheet('${esc(r.date)}','${esc(r.id)}')"><i class="i-edit"></i>编辑</button>
          <button class="btn small red" onclick="requestDelete('${esc(r.id)}')"><i class="i-delete"></i>删除</button>
        </div>
      </div>
    </div>
  `).join('')}</div>`
}

function renderHome(){
  const user=currentUser(), now=new Date(), t=totals(now), today=fmt(now)
  const todayList=records().filter(r=>r.date===today)
  $('main').innerHTML=`
    <div class="stack">
      <section class="panel hero-panel">
        <div class="portrait-wrap">${sprite(user.roleKey||'hero')}</div>
        <div class="hero-info">
          <h1>你好，${displayName(user)}</h1>
          <div class="date-row"><span class="mini-cal"></span>${cnDate(now)} ${week(now)}</div>
          <div class="job-row">职业：${esc(user.role||'勇者')} · LV.${levelFromExp(totalExpForUser(user.id))} · EXP ${totalExpForUser(user.id)}</div>
        </div>
      </section>

      <section class="stats">
        ${statCard('今日','i-clock',t.day)}
        ${statCard('本周','i-calendar',t.week,'week')}
        ${statCard('本月','i-coin',t.month,'month')}
        ${statCard('本年','i-trophy',t.year,'year')}
      </section>

      <section class="panel">
        <div class="section-head">
          <h2>📜 今日记录</h2>
          <span class="count">${todayList.length} 条记录</span>
        </div>
        ${recordList(todayList)}
        <button class="btn full" onclick="openSheet('${today}')">＋ 添加今日加班</button>
      </section>
    </div>
  `
}

function requestDelete(id){
  const r=allRecords().find(v=>v.id===id)
  if(!r){showToast('没有找到记录');return}
  askConfirm('确认删除？',`即将删除 ${r.date} ${r.startTime}-${r.endTime} 的 ${r.duration}h 加班记录。`,()=>{
    set(K.records,allRecords().filter(v=>v.id!==id))
    render();showToast('已删除')
  })
}

function renderCalendar(){
  const y=currentMonth.getFullYear(), m=currentMonth.getMonth()
  const monthRecords=records().filter(r=>{const d=new Date(r.date);return d.getFullYear()===y&&d.getMonth()===m})
  const total=sum(monthRecords)
  const mode=localStorage.getItem(K.view)||'list'
  const today=new Date()
  const addDate=(today.getFullYear()===y&&today.getMonth()===m)?fmt(today):fmt(new Date(y,m,1))
  $('main').innerHTML=`
    <div class="stack">
      <section class="panel">
        <div class="month-main">
          <button class="arrow" onclick="moveMonth(-1)">‹</button>
          <div class="month-title">
            <h2>${y}年${m+1}月</h2>
            <p>本月 ${total}h · ${titleByHours(total)}</p>
          </div>
          <button class="arrow" onclick="moveMonth(1)">›</button>
        </div>
        <div class="view-switch">
          <button class="${mode==='calendar'?'active':''}" onclick="setView('calendar')">月历视图</button>
          <button class="${mode==='list'?'active':''}" onclick="setView('list')">列表视图</button>
        </div>
      </section>
      <button class="btn green calendar-add-top" onclick="openSheet('${addDate}')">＋ 继续添加</button>
      ${mode==='calendar'?calendarHtml(y,m):listHtml(y,m)}
    </div>
  `
}

function moveMonth(delta){currentMonth=new Date(currentMonth.getFullYear(),currentMonth.getMonth()+delta,1);renderCalendar()}
function setView(mode){localStorage.setItem(K.view,mode);renderCalendar()}
function calendarHtml(y,m){
  const days=monthDays(y,m), offset=days[0].getDay()===0?6:days[0].getDay()-1
  const cells=[...Array(offset).fill(null),...days]
  return `
    <section class="panel">
      <div class="legend">
        <span><i class="ot"></i>已加班日期</span>
        <span><i class="off"></i>未加班日期</span>
      </div>
      <div class="week-row">${['一','二','三','四','五','六','日'].map(v=>`<span>${v}</span>`).join('')}</div>
      <div class="calendar-grid">
        ${cells.map(d=>{
          if(!d)return `<div class="day empty-cell"></div>`
          const date=fmt(d), total=sum(records().filter(r=>r.date===date)), has=total>0
          return `<button class="day ${has?'has':''}" onclick="openSheet('${date}')">
            <span class="d">${d.getDate()}</span>
            <span class="h">${has?total+'h':'休息'}</span>
            ${has?'<span class="tag">OT</span>':''}
          </button>`
        }).join('')}
      </div>
    </section>
  `
}
function listHtml(y,m){
  const items=monthDays(y,m).map(d=>{
    const date=fmt(d), rs=records().filter(r=>r.date===date)
    return {d,date,rs,total:sum(rs)}
  }).filter(v=>v.total>0)

  if(!items.length){
    return `<section class="panel"><div class="empty">本月暂无加班记录。<br>列表视图只显示已加班日期。</div></section>`
  }
  return `<div class="stack">${items.map(item=>`
    <section class="panel">
      <div class="section-head">
        <div>
          <h2>${item.d.getMonth()+1}月${item.d.getDate()}日</h2>
          <div class="muted">${week(item.d)} · 今日加班 ${item.total}h</div>
        </div>
        <span class="lv-badge">${level(item.total)}</span>
      </div>
      ${recordList(item.rs)}
    </section>
  `).join('')}</div>`
}

function renderStats(){
  const now=new Date(), t=totals(now), rs=records()
  const days=monthDays(now.getFullYear(),now.getMonth()).map(d=>{
    const total=sum(rs.filter(r=>r.date===fmt(d)));return {label:`${d.getMonth()+1}/${d.getDate()}`,total}
  }).filter(v=>v.total>0)
  const months=Array.from({length:12},(_,i)=>{
    const total=sum(rs.filter(r=>{const d=new Date(r.date);return d.getFullYear()===now.getFullYear()&&d.getMonth()===i}))
    return {label:`${i+1}月`,total}
  }).filter(v=>v.total>0)
  const avg=days.length?Math.round(t.month/days.length*100)/100:0
  const max=days.reduce((a,b)=>b.total>a.total?b:a,{label:'-',total:0})
  $('main').innerHTML=`
    <div class="stack">
      <section class="panel">
        <div class="section-head">
          <h2>📊 统计中心</h2>
          <span class="count">${now.getFullYear()}年度</span>
        </div>
        <p class="muted">本月称号：${titleByHours(t.month)}</p>
        <p class="muted">年度称号：${titleByHours(t.year,'year')}</p>
        <div class="progress"><i style="width:${Math.min(100,t.year/6)}%"></i></div>
      </section>

      <section class="stats">
        ${statCard('本周','i-calendar',t.week,'week')}
        ${statCard('本月','i-coin',t.month,'month')}
        ${statCard('本年','i-trophy',t.year,'year')}
        ${statCard('日均','i-clock',avg)}
      </section>

      <section class="panel">
        <div class="section-head">
          <h2>本月能量条</h2>
          <span class="count">最长 ${max.label} · ${max.total}h</span>
        </div>
        <div class="bars">
          ${days.length?days.slice(-12).map(v=>`
            <div class="bar-row">
              <span>${v.label}</span>
              <div class="bar"><i style="width:${Math.min(100,v.total*18)}%"></i></div>
              <b>${v.total}h</b>
            </div>
          `).join(''):'<div class="empty">本月暂无数据</div>'}
        </div>
      </section>

      <section class="panel">
        <div class="section-head">
          <h2>年度月度统计</h2>
          <span class="count">${t.year}h</span>
        </div>
        <div class="bars">
          ${months.length?months.map(v=>`
            <div class="bar-row">
              <span>${v.label}</span>
              <div class="bar"><i style="width:${Math.min(100,v.total*5)}%"></i></div>
              <b>${v.total}h</b>
            </div>
          `).join(''):'<div class="empty">本年暂无数据</div>'}
        </div>
      </section>
    </div>
  `
}

function renderLeaderboard(){
  const currentMode=localStorage.getItem('oq_v7_rank_mode')||'day'
  const tabs=[['day','日排'],['week','周排'],['month','月排'],['year','年排'],['level','等级']]
  const now=new Date()
  const rows=visibleUsers().map(u=>{
    const periodHours=currentMode==='level'?userTotalInMode(u.id,'all',now):userTotalInMode(u.id,currentMode,now)
    const allHours=userTotalInMode(u.id,'all',now)
    const exp=totalExpForUser(u.id)
    const lv=levelFromExp(exp)
    return {u,periodHours,allHours,exp,lv,progress:levelProgress(exp),title:titleFromExp(exp)}
  }).sort((a,b)=>{
    if(currentMode==='level'){return b.lv-a.lv || b.exp-a.exp || b.allHours-a.allHours}
    return b.periodHours-a.periodHours || b.exp-a.exp
  })
  const titleMap={day:'今日加班排行',week:'本周加班排行',month:'本月加班排行',year:'本年加班排行',level:'等级称号排行'}
  $('main').innerHTML=`
    <div class="stack">
      <section class="panel">
        <div class="section-head"><h2>🏆 排名榜</h2><span class="count">所有用户</span></div>
        <div class="rank-tabs">${tabs.map(t=>`<button class="${currentMode===t[0]?'active':''}" onclick="setRankMode('${t[0]}')">${t[1]}</button>`).join('')}</div>
        <p class="muted">${titleMap[currentMode]} · 1h = 10 EXP · 12级称号按累计 EXP 计算</p>
      </section>
      <section class="panel">
        <div class="rank-list">
          ${rows.map((row,idx)=>rankRow(row,idx,currentMode)).join('') || '<div class="empty">暂无用户数据</div>'}
        </div>
      </section>
    </div>`
}
function rankRow(row,idx,mode){
  const isLevel=mode==='level'
  const main=isLevel?`LV.${row.lv}`:`${row.periodHours}h`
  const sub=isLevel?`EXP ${row.exp}`:`LV.${row.lv} · EXP ${row.exp}`
  return `<div class="rank-row top${idx+1}">
    <div class="rank-no">${idx+1}</div>
    <div class="rank-avatar">${sprite(row.u.roleKey||'hero')}</div>
    <div>
      <div class="rank-name">${displayName(row.u)}${row.u.isAdmin?'<span class="admin-badge">ADMIN</span>':''}</div>
      <div class="rank-role">${esc(row.u.role||'勇者')} · 累计 ${row.allHours}h · ${esc(row.title)}</div>
      <div class="level-meter"><i style="width:${row.progress}%"></i></div>
    </div>
    <div class="rank-score"><b>${main}</b><span>${sub}</span></div>
  </div>`
}
function setRankMode(mode){localStorage.setItem('oq_v7_rank_mode',mode);renderLeaderboard()}

function renderProfile(){
  const user=currentUser(), rs=records()
  $('main').innerHTML=`
    <div class="stack">
      <section class="panel hero-panel">
        <div class="portrait-wrap">${sprite(user.roleKey||'hero')}</div>
        <div class="hero-info">
          <h1>${user.isAdmin?esc(user.username):displayName(user)}${user.isAdmin?'<span class="admin-badge">ADMIN</span>':''}</h1>
          <div class="date-row">职业：${esc(user.role||'勇者')}</div>
          <div class="job-row">本地记录：${rs.length} 条 · LV.${levelFromExp(totalExpForUser(user.id))} · EXP ${totalExpForUser(user.id)}</div>
        </div>
      </section>
      <section class="panel menu">
        <button onclick="exportData()">导出数据 <span>›</span></button>
        <button onclick="requestClear()">清空当前用户记录 <span>›</span></button>
        <button onclick="logout()">退出登录 <span>›</span></button>
      </section>
      ${isAdminUser(user)?renderAdminPanel():''}
    </div>
  `
}
function renderAdminPanel(){
  const list=visibleUsers()
  return `
    <section class="panel">
      <div class="section-head"><h2>管理员面板</h2><span class="count">${list.length} 个普通用户</span></div>
      <p class="muted">管理员账户为隐藏账户：owenlu / 110110。管理员不参与排行和统计，普通用户也看不到。这里仅显示普通用户，可删除账户或设置累计 EXP。</p>
      <div class="admin-list">
        ${list.map(u=>adminUserRow(u)).join('')}
      </div>
    </section>
  `
}
function adminUserRow(u){
  const exp=totalExpForUser(u.id)
  const hours=userTotalInMode(u.id,'all')
  return `<div class="admin-row">
    <div class="rank-avatar">${sprite(u.roleKey||'hero')}</div>
    <div>
      <div class="admin-user-title">${displayName(u)}${u.isAdmin?'<span class="admin-badge">ADMIN</span>':''}</div>
      <div class="admin-user-meta">${esc(u.role||'勇者')} · 记录加班 ${hours}h · LV.${levelFromExp(exp)} · EXP ${exp}</div>
      <div class="admin-controls">
        <input id="adminExp_${esc(u.id)}" type="number" min="0" step="1" value="${exp}" placeholder="设置EXP">
        <button class="btn" onclick="adminSaveExp('${esc(u.id)}')">保存EXP</button>
        <button class="btn red" onclick="adminDeleteUser('${esc(u.id)}')" ${u.isAdmin?'disabled title="管理员不可删除"':''}>删除</button>
      </div>
    </div>
  </div>`
}
function adminSaveExp(userId){
  if(!isAdminUser())return showToast('没有管理员权限')
  const input=$(`adminExp_${userId}`)
  const value=Math.max(0,Math.round(Number(input?.value||0)))
  const list=users().map(u=>u.id===userId?{...u,expOverride:value}:u)
  saveUsers(list)
  renderProfile()
  showToast('EXP 已更新')
}
function adminDeleteUser(userId){
  if(!isAdminUser())return showToast('没有管理员权限')
  const target=users().find(u=>u.id===userId)
  if(!target)return showToast('没有找到用户')
  if(target.isAdmin)return showToast('管理员不可删除')
  askConfirm('确认删除账户？',`即将删除用户 ${target.username} 及其全部加班记录，删除后无法恢复。`,()=>{
    saveUsers(users().filter(u=>u.id!==userId))
    set(K.records,allRecords().filter(r=>r.userId!==userId))
    renderProfile()
    showToast('用户已删除')
  })
}

let exportScope='week'

function mdCell(value){
  return String(value??'').replace(/\|/g,'\\|').replace(/\n/g,'<br>')
}
function mdTable(headers,rows){
  return `| ${headers.map(mdCell).join(' | ')} |\n| ${headers.map(()=> '---').join(' | ')} |\n`+
    rows.map(row=>`| ${row.map(mdCell).join(' | ')} |`).join('\n')
}
function setExportScope(scope){
  exportScope=scope
  refreshExportPreview()
}
function getExportRange(){
  const now=new Date()

  if(exportScope==='week'){
    const start=monday(now)
    const end=new Date(start)
    end.setDate(start.getDate()+6)
    end.setHours(23,59,59,999)
    return {
      label:`本周数据 ${fmt(start)} 至 ${fmt(end)}`,
      start,
      end
    }
  }

  if(exportScope==='month'){
    const value=$('exportMonth')?.value || `${now.getFullYear()}-${pad(now.getMonth()+1)}`
    const [year,month]=value.split('-').map(Number)
    const start=new Date(year,month-1,1)
    const end=new Date(year,month,0)
    end.setHours(23,59,59,999)
    return {
      label:`指定月份 ${year}年${month}月`,
      start,
      end
    }
  }

  const year=Number($('exportYear')?.value || now.getFullYear())
  const start=new Date(year,0,1)
  const end=new Date(year,11,31)
  end.setHours(23,59,59,999)
  return {
    label:`指定年度 ${year}年`,
    start,
    end
  }
}
function recordsInRange(start,end){
  return records()
    .filter(r=>{
      const d=new Date(r.date)
      return d>=start && d<=end
    })
    .sort((a,b)=>`${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`))
}
function buildMarkdownExport(){
  const u=currentUser()
  const range=getExportRange()
  const rs=recordsInRange(range.start,range.end)
  const total=sum(rs)

  const summary=mdTable(
    ['项目','数值'],
    [
      ['导出范围',range.label],
      ['导出时间',new Date().toLocaleString()],
      ['用户名',u.username],
      ['称号',titleFromExp(totalExpForUser(u.id))],
      ['职业',u.role||'勇者'],
      ['记录条数',rs.length],
      ['合计时长',`${total}h`]
    ]
  )

  const detail=mdTable(
    ['日期','开始时间','结束时间','加班时长(h)','类型','备注'],
    rs.map(r=>[r.date,r.startTime,r.endTime,r.duration,r.type,r.remark||''])
  )

  return `# 2F Overtime Dungeon 加班数据导出\n\n## 导出汇总\n\n${summary}\n\n## 加班记录明细\n\n${detail}\n`
}
function refreshExportButtons(){
  ;['week','month','year'].forEach(scope=>{
    const btn=$(`exportScope_${scope}`)
    if(btn)btn.classList.toggle('active',exportScope===scope)
  })
  const monthBox=$('exportMonth')
  const yearBox=$('exportYear')
  if(monthBox)monthBox.disabled=exportScope!=='month'
  if(yearBox)yearBox.disabled=exportScope!=='year'
}
function refreshExportPreview(){
  refreshExportButtons()
  const box=$('exportText')
  if(box)box.value=buildMarkdownExport()
}
function exportData(){
  const now=new Date()
  exportScope='week'
  const monthBox=$('exportMonth')
  const yearBox=$('exportYear')
  if(monthBox)monthBox.value=`${now.getFullYear()}-${pad(now.getMonth()+1)}`
  if(yearBox)yearBox.value=now.getFullYear()
  const mask=$('exportMask')
  if(mask)mask.classList.add('show')
  refreshExportPreview()
}
function exportFilename(){
  const u=currentUser()
  const range=getExportRange()
  let tag='week'
  if(exportScope==='month')tag=($('exportMonth')?.value||'month')
  if(exportScope==='year')tag=($('exportYear')?.value||'year')
  return `overtime-${u?.username||'user'}-${tag}.md`
}
function downloadExportMarkdown(){
  const text=buildMarkdownExport()
  const filename=exportFilename()
  try{
    const a=document.createElement('a')
    a.href='data:text/markdown;charset=utf-8,'+encodeURIComponent(text)
    a.download=filename
    a.rel='noopener'
    a.style.display='none'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    showToast('已生成 Markdown')
  }catch(err){
    showToast('请复制 Markdown')
  }
  const box=$('exportText')
  if(box)box.value=text
}
function closeExport(){
  const mask=$('exportMask')
  if(mask)mask.classList.remove('show')
}
async function copyExportText(){
  const text=$('exportText')?.value || buildMarkdownExport()
  if(!text){
    showToast('没有可复制的数据')
    return
  }

  try{
    if(navigator.clipboard && window.isSecureContext){
      await navigator.clipboard.writeText(text)
    }else{
      const area=$('exportText')
      area.value=text
      area.focus()
      area.select()
      document.execCommand('copy')
    }
    showToast('已复制 Markdown')
  }catch(err){
    const area=$('exportText')
    area.value=text
    area.focus()
    area.select()
    showToast('请手动长按复制')
  }
}

function requestClear(){
  askConfirm('确认清空？','将删除当前用户所有加班记录，删除后无法恢复。',()=>{
    const u=currentUser()
    set(K.records,allRecords().filter(r=>r.userId!==u.id))
    render();showToast('已清空')
  })
}
function logout(){localStorage.removeItem(K.current);page='login';render()}

function renderTypeGrid(){
  $('typeGrid').innerHTML=types.map(t=>`<button class="${selectedType===t?'active':''}" onclick="pickType('${t}')">${t}</button>`).join('')
}
function pickType(type){selectedType=type;renderTypeGrid()}
function openSheet(date,id=''){
  const r=records().find(v=>v.id===id)
  $('sheetTitle').textContent=r?'编辑加班记录':'添加加班记录'
  $('editId').value=id
  $('fDate').value=r?r.date:date
  $('fStart').value=r?r.startTime:'18:30'
  $('fEnd').value=r?r.endTime:'21:00'
  $('fRemark').value=r?r.remark:''
  selectedType=r?r.type:'设计'
  renderTypeGrid()
  $('formError').textContent=''
  updateDurationPreview()
  $('sheet').classList.add('show')
}
function closeSheet(){$('sheet').classList.remove('show')}
function updateDurationPreview(){$('durationPreview').textContent=duration($('fStart').value,$('fEnd').value)+'h'}
function saveRecord(){
  const user=currentUser(), id=$('editId').value, date=$('fDate').value, start=$('fStart').value, end=$('fEnd').value
  const du=duration(start,end)
  if(!date){$('formError').textContent='请选择日期';return}
  if(du<=0){$('formError').textContent='结束时间必须晚于开始时间';return}
  let next=allRecords()
  const payload={date,startTime:start,endTime:end,duration:du,type:selectedType,remark:$('fRemark').value.trim(),updatedAt:new Date().toISOString()}
  if(id) next=next.map(r=>r.id===id?{...r,...payload}:r)
  else next.push({id:uid('rec'),userId:user.id,...payload,createdAt:new Date().toISOString()})
  set(K.records,next);closeSheet();render();showToast(id?'已更新':'已添加')
}
boot()
