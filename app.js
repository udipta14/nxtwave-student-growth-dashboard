const regions = [
  {name:'Telangana', weight:.23, lift:1.03},
  {name:'Andhra Pradesh', weight:.19, lift:1.06},
  {name:'Karnataka', weight:.16, lift:.99},
  {name:'Maharashtra', weight:.14, lift:.96},
  {name:'Delhi NCR', weight:.12, lift:1.00},
  {name:'Tamil Nadu', weight:.10, lift:.98},
  {name:'Other', weight:.06, lift:.91}
];
const languages = [
  {name:'Telugu', weight:.25, conv:.086},
  {name:'English', weight:.30, conv:.075},
  {name:'Hindi', weight:.20, conv:.064},
  {name:'Kannada', weight:.11, conv:.079},
  {name:'Tamil', weight:.09, conv:.071},
  {name:'Other', weight:.05, conv:.068}
];
const channels = [
  {name:'Google', weight:.24, conv:1.08, cpl:980, campaigns:[{name:'Google - Brand Search',weight:.45,lift:1.10},{name:'Google - Course Search',weight:.35,lift:1.00},{name:'Google - Competitor Search',weight:.20,lift:.90}]},
  {name:'Meta', weight:.27, conv:.82, cpl:590, campaigns:[{name:'Meta - Prospecting',weight:.55,lift:.90},{name:'Meta - Retargeting',weight:.30,lift:1.15},{name:'Meta - Lead Form',weight:.15,lift:.75}]},
  {name:'Organic', weight:.37, conv:1.12, cpl:110, campaigns:[{name:'Organic - Direct & SEO',weight:1,lift:1}]},
  {name:'Referral', weight:.12, conv:1.20, cpl:240, campaigns:[{name:'Referral - Student & Partner',weight:1,lift:1}]}
];
const programs = [
  {name:'Full Stack', weight:.40, conv:1.02, fee:52000},
  {name:'Data Science', weight:.34, conv:.96, fee:49000},
  {name:'GenAI', weight:.26, conv:.94, fee:43000}
];
const cohorts = [
  {month:'May 2026', short:'May', leads:6900},
  {month:'Jun 2026', short:'Jun', leads:7600},
  {month:'Jul 2026', short:'Jul', leads:8200},
  {month:'Aug 2026', short:'Aug', leads:8900},
  {month:'Sep 2026', short:'Sep', leads:10100},
  {month:'Oct 2026', short:'Oct', leads:10900}
];
const baseConv=.071;
const data=[];

for(const cohort of cohorts){
  for(const region of regions){
    for(const language of languages){
      for(const channel of channels){
      for(const campaign of channel.campaigns){
        for(const program of programs){
          const share=region.weight*language.weight*channel.weight*campaign.weight*program.weight;
          const leads=Math.max(1,Math.round(cohort.leads*share));
          const qualified=Math.round(leads*(.61+(channel.conv-1)*.07));
          const booked=Math.round(qualified*.56);
          const attended=Math.round(booked*.69);
          const targetRate=baseConv*(language.conv/.075)*region.lift*channel.conv*campaign.lift*program.conv;
          const enrolled=Math.min(attended,Math.round(leads*targetRate));
          const paid=Math.round(enrolled*.83);
          const refunds=Math.round(paid*program.fee*.025);
          const revenue=Math.max(0,paid*program.fee-refunds);
          const spend=Math.round(leads*channel.cpl);
          const retentionBase=.80+(region.lift-1)*.22+(program.conv-1)*.08;
          data.push({month:cohort.month,monthShort:cohort.short,region:region.name,language:language.name,channel:channel.name,campaign:campaign.name,program:program.name,leads,qualified,booked,attended,enrolled,paid,revenue,spend,active30:retentionBase+.08,active60:retentionBase-.01,active90:retentionBase-.10});
        }
      }
    }
    }
  }
}

const $=selector=>document.querySelector(selector);
const $$=selector=>[...document.querySelectorAll(selector)];
const fmtInt=value=>new Intl.NumberFormat('en-IN',{maximumFractionDigits:0}).format(Math.round(value||0));
const fmtPct=value=>`${(value*100).toFixed(1)}%`;
const fmtMoney=value=>{
  if(value>=1e7)return `₹${(value/1e7).toFixed(2)} Cr`;
  if(value>=1e5)return `₹${(value/1e5).toFixed(1)} L`;
  return `₹${fmtInt(value)}`;
};
const sum=(rows,key)=>rows.reduce((total,row)=>total+row[key],0);
const ratio=(num,den)=>den?num/den:0;
let toastTimer;

function populateCampaignFilter(){
  const channel=$('#channel-filter').value,select=$('#campaign-filter'),previous=select.value;
  select.innerHTML='<option value="all">All campaigns</option>';
  channels.filter(item=>channel==='all'||item.name===channel).flatMap(item=>item.campaigns.map(campaign=>campaign.name)).forEach(value=>{const option=document.createElement('option');option.value=value;option.textContent=value;select.appendChild(option);});
  select.value=[...select.options].some(option=>option.value===previous)?previous:'all';
}
function populateFilters(){
  const maps=[['region-filter',regions.map(item=>item.name)],['language-filter',languages.map(item=>item.name)],['channel-filter',channels.map(item=>item.name)],['course-filter',programs.map(item=>item.name)]];
  maps.forEach(([id,values])=>{const select=document.getElementById(id);values.forEach(value=>{const option=document.createElement('option');option.value=value;option.textContent=value;select.appendChild(option);});});
  populateCampaignFilter();
}
function selectedRows(){
  const region=$('#region-filter').value,language=$('#language-filter').value,channel=$('#channel-filter').value,campaign=$('#campaign-filter').value,program=$('#course-filter').value,period=$('#period-filter').value;
  let rows=data.filter(row=>(region==='all'||row.region===region)&&(language==='all'||row.language===language)&&(channel==='all'||row.channel===channel)&&(campaign==='all'||row.campaign===campaign)&&(program==='all'||row.program===program));
  if(period==='3')rows=rows.filter(row=>['Aug','Sep','Oct'].includes(row.monthShort));
  if(period==='1')rows=rows.filter(row=>row.monthShort==='Oct');
  return rows;
}
function aggregate(rows){
  const metrics={leads:0,qualified:0,booked:0,attended:0,enrolled:0,paid:0,revenue:0,spend:0,active30:0,active60:0,active90:0};
  for(const key of Object.keys(metrics))metrics[key]=sum(rows,key);
  metrics.leadToEnroll=ratio(metrics.enrolled,metrics.leads);
  metrics.attendRate=ratio(metrics.attended,metrics.booked);
  metrics.paidRate=ratio(metrics.paid,metrics.enrolled);
  metrics.cac=ratio(metrics.spend,metrics.enrolled);
  metrics.rpe=ratio(metrics.revenue,metrics.enrolled);
  metrics.retention30=ratio(sum(rows,'paid')?rows.reduce((a,r)=>a+r.paid*r.active30,0):0,metrics.paid);
  metrics.retention60=ratio(rows.reduce((a,r)=>a+r.paid*r.active60,0),metrics.paid);
  metrics.retention90=ratio(rows.reduce((a,r)=>a+r.paid*r.active90,0),metrics.paid);
  return metrics;
}
function groupRows(rows,key){
  const groups=new Map();
  rows.forEach(row=>{const k=row[key];if(!groups.has(k))groups.set(k,[]);groups.get(k).push(row);});
  return [...groups.entries()].map(([name,items])=>({name,rows:items,metrics:aggregate(items)}));
}
function renderFunnel(element,metrics){
  const stages=[
    {label:'New leads',value:metrics.leads},
    {label:'Qualified',value:metrics.qualified},
    {label:'Counseling booked',value:metrics.booked},
    {label:'Counseling attended',value:metrics.attended},
    {label:'Enrolled',value:metrics.enrolled},
    {label:'Paid / active',value:metrics.paid}
  ];
  const max=stages[0].value||1;
  element.innerHTML=stages.map((stage,index)=>{
    const stepRate=index===0?1:ratio(stage.value,stages[index-1].value);
    const overallRate=ratio(stage.value,max);
    return `<div class="funnel-row"><div class="funnel-name"><span class="funnel-step">${String(index+1).padStart(2,'0')}</span>${stage.label}</div><div class="funnel-track"><div class="funnel-fill" style="width:${Math.max(1,overallRate*100)}%"></div></div><strong class="funnel-number">${fmtInt(stage.value)}</strong><span class="funnel-rate">${index===0?'100%':fmtPct(stepRate)}</span></div>`;
  }).join('');
}
function renderLanguageChart(element,rows){
  const groups=groupRows(rows,'language').map(group=>({name:group.name,leads:group.metrics.leads,enrolled:group.metrics.enrolled,rate:group.metrics.leadToEnroll})).sort((a,b)=>b.rate-a.rate);
  const max=Math.max(...groups.map(item=>item.rate),.01);
  element.innerHTML=groups.map((item,index)=>`<div class="language-row ${index===0?'top':''}"><span class="language-name">${item.name}</span><div class="language-track"><div class="language-fill" style="width:${Math.max(3,item.rate/max*100)}%"></div></div><strong class="language-rate">${fmtPct(item.rate)}</strong><span class="language-leads">${fmtInt(item.leads)} leads</span></div>`).join('');
}
function renderRegionTable(rows){
  const groups=groupRows(rows,'region').sort((a,b)=>b.metrics.revenue-a.metrics.revenue);
  $('#region-table').innerHTML=groups.map(group=>`<tr><td>${group.name}</td><td>${fmtInt(group.metrics.leads)}</td><td>${fmtInt(group.metrics.enrolled)}</td><td class="table-rate">${fmtPct(group.metrics.leadToEnroll)}</td><td class="table-revenue">${fmtMoney(group.metrics.revenue)}</td></tr>`).join('');
}
function renderSourceChart(rows){
  const groups=groupRows(rows,'channel').sort((a,b)=>b.metrics.leads-a.metrics.leads);
  const max=Math.max(...groups.map(group=>group.metrics.leads),1);
  $('#source-chart').innerHTML=groups.map(group=>`<div class="source-row"><div class="source-line"><span>${group.name} · ${fmtPct(group.metrics.leadToEnroll)} enrolled</span><strong>${fmtInt(group.metrics.leads)} leads</strong></div><div class="source-track"><div class="source-fill" style="width:${group.metrics.leads/max*100}%"></div></div></div>`).join('');
}
function renderCohorts(rows){
  const groups=groupRows(rows,'month').sort((a,b)=>cohorts.findIndex(m=>m.month===a.name)-cohorts.findIndex(m=>m.month===b.name));
  const maxRevenue=Math.max(...groups.map(g=>g.metrics.revenue),1);
  $('#revenue-chart').innerHTML=groups.map(group=>`<div class="revenue-column"><span class="revenue-value">${fmtMoney(group.metrics.revenue)}</span><div class="revenue-bar" style="height:${Math.max(7,group.metrics.revenue/maxRevenue*70)}%"></div><span class="revenue-month">${group.rows[0]?.monthShort||group.name}</span></div>`).join('');
  $('#retention-chart').innerHTML=`<div class="retention-row header"><span>COHORT</span><span>30 DAY</span><span>60 DAY</span><span>90 DAY</span></div>`+groups.map(group=>`<div class="retention-row"><span>${group.rows[0]?.monthShort||group.name}</span>${[['retention30',group.metrics.retention30],['retention60',group.metrics.retention60],['retention90',group.metrics.retention90]].map(([key,value])=>`<span class="retention-cell" style="background:rgba(34,168,143,${.07+value*.22})">${fmtPct(value)}</span>`).join('')}</div>`).join('');
  $('#cohort-table').innerHTML=groups.map(group=>`<tr><td>${group.name}</td><td>${fmtInt(group.metrics.enrolled)}</td><td>${fmtPct(group.metrics.retention30)}</td><td>${fmtPct(group.metrics.retention60)}</td><td>${fmtPct(group.metrics.retention90)}</td><td>${fmtMoney(group.metrics.rpe)}</td></tr>`).join('');
  $('#cohort-kpis').innerHTML=[['Active at 30 days',fmtPct(aggregate(rows).retention30),'Sample paid students still active'],['Active at 90 days',fmtPct(aggregate(rows).retention90),'Compare intake cohorts fairly'],['Revenue per enrollment',fmtMoney(aggregate(rows).rpe),'Collected revenue ÷ enrollments']].map(([label,value,note])=>`<article class="cohort-kpi"><span>${label}</span><strong>${value}</strong><small>${note}</small></article>`).join('');
}
function renderOverviewInsight(rows,metrics){
  const langs=groupRows(rows,'language').sort((a,b)=>b.metrics.leadToEnroll-a.metrics.leadToEnroll);
  const regs=groupRows(rows,'region').sort((a,b)=>b.metrics.revenue-a.metrics.revenue);
  const best=langs[0],region=regs[0];
  const overall=metrics.leadToEnroll;
  if(!best||!region){$('#overview-insight-title').textContent='No data for these filters';$('#overview-insight-copy').textContent='Reset or widen the filters to compare groups.';$('#overview-decision').textContent='Confirm the selected filters include leads and enrollments.';return;}
  $('#overview-insight-title').textContent=`${best.name} is the strongest converting language in this sample.`;
  $('#overview-insight-copy').textContent=`It converts ${fmtPct(best.metrics.leadToEnroll)} from lead to enrollment, versus ${fmtPct(overall)} overall. ${region.name} contributes the most collected revenue (${fmtMoney(region.metrics.revenue)}).`;
  $('#overview-decision').textContent=`Pilot a language-specific follow-up and compare against a holdout. Check region and program mix before moving budget.`;
}
function renderSummary(rows,metrics){
  const byLang=groupRows(rows,'language').sort((a,b)=>b.metrics.leadToEnroll-a.metrics.leadToEnroll);
  const byChannel=groupRows(rows,'channel').sort((a,b)=>b.metrics.leadToEnroll-a.metrics.leadToEnroll);
  const byRegion=groupRows(rows,'region').sort((a,b)=>b.metrics.revenue-a.metrics.revenue);
  const best=byLang[0],channel=byChannel[0],region=byRegion[0];
  $('#executive-headline').textContent=`${fmtInt(metrics.leads)} leads → ${fmtInt(metrics.enrolled)} enrollments (${fmtPct(metrics.leadToEnroll)}).`;
  $('#executive-subhead').textContent=`Selected demo view shows ${fmtMoney(metrics.revenue)} collected revenue and ${fmtPct(metrics.retention90)} 90-day activity among paid students.`;
  const insights=[
    {cat:'LANGUAGE',badge:'TEST',title:best?`${best.name}: ${fmtPct(best.metrics.leadToEnroll)} lead-to-enrollment`: 'Language comparison unavailable',text:best?`${fmtInt(best.metrics.leads)} leads and ${fmtInt(best.metrics.enrolled)} enrollments in the selected sample.`:'Widen the filters to compare languages.',action:'Test a localized follow-up. Compare like-for-like region, channel and program before scaling.'},
    {cat:'CHANNEL',badge:'EFFICIENCY',title:channel?`${channel.name} has the highest sample conversion`: 'Channel comparison unavailable',text:channel?`${fmtPct(channel.metrics.leadToEnroll)} of its leads enroll; compare this with cost per enrollment, not lead cost alone.`:'Widen the filters to compare channels.',action:'Review spend and counselor capacity together; pilot a budget shift only after checking downstream quality.'},
    {cat:'REGION + REVENUE',badge:'PLAN',title:region?`${region.name} leads sample revenue`: 'Region comparison unavailable',text:region?`${fmtMoney(region.metrics.revenue)} collected revenue from ${fmtInt(region.metrics.enrolled)} enrollments.`:'Widen the filters to compare regions.',action:'Check whether growth comes from more leads, better conversion, or higher collected revenue per student.'}
  ];
  $('#insight-grid').innerHTML=insights.map(item=>`<article class="insight-card"><div class="insight-top"><span class="insight-category">${item.cat}</span><span class="priority-chip">${item.badge}</span></div><h3>${item.title}</h3><p>${item.text}</p><div class="insight-action"><strong>Decision to consider:</strong> ${item.action}</div></article>`).join('');
  const decisions=[
    ['Focus on quality','Compare enrollment and collected revenue by source, not only raw lead volume.'],
    ['Protect learner experience','Check counselor response time and attendance before increasing campaign volume.'],
    ['Run a measured pilot','Use a holdout and a clear success metric before rolling out a new message or budget change.']
  ];
  $('#decision-list').innerHTML=decisions.map(([title,copy],index)=>`<div class="decision-item"><span class="decision-number">${index+1}</span><div><strong>${title}</strong><p>${copy}</p></div></div>`).join('');
  $('#talk-track-text').textContent=`“I’d first agree on the funnel and metric definitions, then join lead, counseling, enrollment and payment data. I’d show where students drop off by region and language, validate any unusual spikes, and recommend a small experiment with a clear success measure.”`;
}
function render(){
  const rows=selectedRows(),m=aggregate(rows);
  $('#filter-result').textContent=`${fmtInt(m.leads)} sample leads in view`;
  $('#kpi-leads').textContent=fmtInt(m.leads);
  $('#kpi-conversion').textContent=fmtPct(m.leadToEnroll);
  $('#kpi-enrollments').textContent=fmtInt(m.enrolled);
  $('#kpi-revenue').textContent=fmtMoney(m.revenue);
  renderFunnel($('#overview-funnel'),m);
  renderFunnel($('#detail-funnel'),m);
  renderLanguageChart($('#language-chart'),rows);
  renderLanguageChart($('#language-chart-detail'),rows);
  renderRegionTable(rows);
  renderSourceChart(rows);
  renderCohorts(rows);
  renderOverviewInsight(rows,m);
  renderSummary(rows,m);
}
function showView(name){
  const labels={overview:'Executive overview',funnel:'Funnel explorer',cohorts:'Cohorts & revenue',summary:'Leadership summary'};
  $$('.nav-link').forEach(item=>{const active=item.dataset.view===name;item.classList.toggle('active',active);if(active)item.setAttribute('aria-current','page');else item.removeAttribute('aria-current');});
  $$('.view').forEach(section=>{const active=section.id===`view-${name}`;section.classList.toggle('active',active);section.hidden=!active;});
  $('#breadcrumb-current').textContent=labels[name]||labels.overview;
  window.scrollTo({top:0,behavior:'smooth'});
}
function showToast(message){const toast=$('#toast');toast.textContent=message;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),2200);}
populateFilters();
render();
$$('.nav-link').forEach(item=>item.addEventListener('click',()=>showView(item.dataset.view)));
$$('[data-view-link]').forEach(item=>item.addEventListener('click',()=>showView(item.dataset.viewLink)));
['period-filter','region-filter','language-filter','campaign-filter','course-filter'].forEach(id=>document.getElementById(id).addEventListener('change',render));
$('#channel-filter').addEventListener('change',()=>{populateCampaignFilter();render();});
$('#reset-filters').addEventListener('click',()=>{['region-filter','language-filter','channel-filter','campaign-filter','course-filter'].forEach(id=>document.getElementById(id).value='all');populateCampaignFilter();$('#period-filter').value='all';render();showToast('Filters reset to the full sample');});
$('#copy-talk-track').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('#talk-track-text').textContent);showToast('Interview summary copied');}catch{showToast('Clipboard is unavailable in this browser');}});


The focused UI element is 1 AXWebArea raw.githubusercontent.com/udipta14/nxtwave-student-growth-dashboard/refs/heads/main/app.js
