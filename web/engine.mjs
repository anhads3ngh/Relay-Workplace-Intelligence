export function validate(tasks) {
  if (!Array.isArray(tasks) || tasks.length > 200) throw Error('Expected at most 200 tasks');
  const ids = new Set();
  for (const t of tasks) {
    if (!t || typeof t.id !== 'string' || !/^[\w-]{1,60}$/.test(t.id) || ids.has(t.id)) throw Error('Task IDs must be unique');
    ids.add(t.id);
    if (typeof t.title !== 'string' || !t.title.trim() || t.title.length > 120 || typeof t.owner !== 'string' || t.owner.length > 60 || typeof t.team !== 'string' || t.team.length > 60) throw Error('Invalid task details');
    if (!Number.isInteger(t.duration) || t.duration < 1 || t.duration > 90 || !Number.isInteger(t.due) || t.due < 1 || t.due > 1000) throw Error('Duration and target must be positive whole days');
    if (!['todo','doing','done'].includes(t.status) || !Array.isArray(t.deps) || new Set(t.deps).size !== t.deps.length) throw Error('Invalid status or dependencies');
  }
  for (const t of tasks) for (const d of t.deps) if (!ids.has(d) || d === t.id) throw Error('Invalid dependency');
  return true;
}
export function analyze(tasks, delays = {}) {
  validate(tasks);
  const by = new Map(tasks.map(t=>[t.id,t]));
  const next = new Map(tasks.map(t=>[t.id,[]]));
  const indegree = new Map(tasks.map(t=>[t.id,t.deps.length]));
  for (const t of tasks) for (const d of t.deps) next.get(d).push(t.id);
  const queue = tasks.filter(t=>!t.deps.length).map(t=>t.id), order=[], result=Object.create(null);
  for (let i=0;i<queue.length;i++) {
    const id=queue[i], t=by.get(id), delay=Object.hasOwn(delays,id)?delays[id]:0;
    if (!Number.isInteger(delay)||delay<0||delay>90) throw Error('Invalid delay');
    const start=Math.max(0,...t.deps.map(d=>result[d].finish));
    const duration=t.duration+delay, finish=start+duration;
    result[id]={start,finish,duration,late:Math.max(0,finish-t.due),blocked:t.status!=='done'&&t.deps.some(d=>by.get(d).status!=='done')};
    order.push(id);
    for (const child of next.get(id)) { indegree.set(child,indegree.get(child)-1); if (!indegree.get(child)) queue.push(child); }
  }
  if(order.length!==tasks.length) throw Error('Dependencies would create a cycle');
  const finish=Math.max(0,...order.map(id=>result[id].finish));
  for(const id of [...order].reverse()) {
    const r=result[id], children=next.get(id);
    const latestFinish=children.length?Math.min(...children.map(c=>result[c].latestStart)):finish;
    r.latestStart=latestFinish-r.duration; r.slack=r.latestStart-r.start; r.critical=r.slack===0;
  }
  return {order,finish,result,critical:order.filter(id=>result[id].critical),atRisk:order.filter(id=>result[id].late>0&&by.get(id).status!=='done'),blocked:order.filter(id=>result[id].blocked)};
}
export function compare(tasks,id,days) {
  if (!tasks.some(t=>t.id===id)) throw Error('Unknown task');
  const base=analyze(tasks), scenario=analyze(tasks,{[id]:days});
  return {base,scenario,delta:scenario.finish-base.finish,affected:scenario.order.filter(k=>k!==id&&scenario.result[k].finish>base.result[k].finish)};
}
export const seed = [
{id:'research',title:'Customer discovery',owner:'Maya Chen',team:'Product',duration:3,due:3,status:'done',deps:[]},
{id:'design',title:'Interaction design',owner:'Liam Park',team:'Design',duration:4,due:7,status:'done',deps:['research']},
{id:'schema',title:'API contract & data model',owner:'Anika Rao',team:'Platform',duration:3,due:6,status:'done',deps:['research']},
{id:'backend',title:'Workflow service',owner:'Jordan Lee',team:'Platform',duration:5,due:12,status:'doing',deps:['schema']},
{id:'frontend',title:'Workspace experience',owner:'Sam Rivera',team:'Product',duration:5,due:12,status:'doing',deps:['design','schema']},
{id:'sync',title:'Integrate client & API',owner:'Jordan Lee',team:'Platform',duration:3,due:15,status:'todo',deps:['backend','frontend']},
{id:'docs',title:'Onboarding & documentation',owner:'Maya Chen',team:'Product',duration:3,due:13,status:'doing',deps:['design']},
{id:'qa',title:'Regression & accessibility QA',owner:'Anika Rao',team:'Quality',duration:4,due:18,status:'todo',deps:['sync']},
{id:'launch',title:'Release to beta',owner:'Sam Rivera',team:'Product',duration:1,due:20,status:'todo',deps:['qa','docs']}
];

