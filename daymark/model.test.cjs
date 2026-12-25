const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(__dirname+'/index.html','utf8');
const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length,2);
const M = vm.runInNewContext(scripts[0][1]+'\nDaymark;');
new vm.Script(scripts[1][1]);
const today='2026-12-25';
const task=(o={})=>({id:'a',title:'测试任务',notes:'甲',project:'',bucket:'inbox',start:'',due:'',done:'',tags:[],checks:[],...o});
test('收件箱、随时、项目和将来某天',()=>{
 assert(M.matches(task(),'inbox',today));
 const p=M.normalize(task({project:'p1'}));assert(M.matches(p,'p:p1',today));assert(M.matches(p,'anytime',today));assert(!M.matches(p,'inbox',today));
 assert(M.matches(task({bucket:'someday'}),'someday',today));
});
test('今天包括逾期，未来任务不进入今天',()=>{
 assert(M.matches(task({start:today}),'today',today));
 assert(M.matches(task({due:'2026-12-23'}),'today',today));
 assert(M.matches(task({start:'2026-12-26'}),'upcoming',today));
 assert(!M.matches(task({start:'2026-12-26'}),'today',today));
 assert.equal(M.actionDay(task({start:'2026-12-30',due:'2026-12-26'})),'2026-12-26');
});
test('完成的任务只出现在日志而不在项目或今天',()=>{
 const t=task({project:'p1',start:today,done:today});
 assert(M.matches(t,'log',today));assert(!M.matches(t,'today',today));assert(!M.matches(t,'p:p1',today));
 t.done='';assert(M.matches(t,'today',today));
});
test('搜索包括备注、标签与清单',()=>{
 const t=task({tags:['HOME'],checks:[{label:'买菜',done:false}]});assert(M.textMatch(t,'home'));assert(M.textMatch(t,'买菜'));assert(M.textMatch(t,'甲'));assert(!M.textMatch(t,'乙'));
});
test('备份验证拒绝重复 ID、无效日期、遗失项目与错误类型',()=>{
 const base={version:1,projects:[{id:'p1',name:'测试',area:'工作'}],tasks:[task({project:'p1'})]};
 assert(M.validate(JSON.parse(JSON.stringify(base))));
 for(const tasks of [[task(),task()],[task({start:'2026-02-30'})],[task({project:'missing'})],[task({checks:[{label:'a',done:'yes'}]})]])assert(!M.validate({...base,tasks}));
});
test('编辑同名检查项只继承一次完成状态',()=>{
 const x=M.editChecks('买菜\n洗衣\n买菜',[{label:'买菜',done:true}]);
 assert.deepEqual(Array.from(x.map(c=>c.done)),[true,false,false]);
});
test('日期按用户本地时间格式化',()=>assert.equal(M.day(new Date(2026,0,2,23,30)),'2026-01-02'));
