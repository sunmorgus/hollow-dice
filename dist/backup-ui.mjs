import {encodeBackup,decodeBackup,replaceSave,sizeLimit} from './backups.mjs?v=188';
import {catalog,tiers,companions} from './armory.mjs?v=188';
import {HERO_CLASSES} from './game.mjs?v=188';

function summary(data) {
  const id=data.run?.classId ?? data.profile.lastClass;
  const name=HERO_CLASSES[id]?.name ?? 'No class';
  const place=data.run ? 'Floor '+data.run.floor+(data.run.phase==='lost'?' (defeated)':'') : 'Camp';
  return name+' · '+place+' · '+data.profile.gold+' gold';
}
export function setupBackups(get,key,current,onReplace) {
  const modal=get('backups'), file=get('backup-file'), status=get('backup-status');
  const close=get('backup-close'), confirm=get('backup-confirm');
  const recovery=key+'-recovery';
  let pending,expected,request=0,busy=false;
  function reset() {
    request++;
    pending=null;
    file.value='';
    get('backup-options').hidden=false;
    get('backup-preview').hidden=true;
    close.textContent='Back';
    status.textContent='';
    modal.scrollTop=0;
  }
  function open() {
    reset();
    modal.showModal();
    try {
      expected=current();
      get('backup-current').textContent='Current · '+summary(JSON.parse(expected));
      get('backup-recover').hidden=!localStorage.getItem(recovery);
    } catch {
      get('backup-options').hidden=true;
      status.textContent='Cannot access local saves. Check browser storage.';
    }
  }
  for (const id of ['camp-backup','run-backup']) get(id).addEventListener('click',open);
  modal.addEventListener('close',reset);
  modal.addEventListener('cancel',e=>{ if (busy) e.preventDefault(); });
  close.addEventListener('click',()=>pending ? reset() : modal.close());
  get('backup-export').addEventListener('click',async()=>{
    try {
      const text=await encodeBackup(expected);
      const link=document.createElement('a');
      const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));
      link.href=url;
      link.download='Hollow-Dice-'+new Date().toISOString().slice(0,19).replaceAll(':','-')+'.json';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
      status.textContent='Keep the downloaded JSON file somewhere safe.';
    } catch { status.textContent='Could not export this save. Your progress is unchanged.'; }
  });
  async function preview(upload) {
    const id=++request;
    status.textContent='Checking save…';
    try {
      if (upload?.size>sizeLimit) throw Error('Choose a file under 2 MB.');
      const source=upload ? await upload.text() : localStorage.getItem(recovery);
      const {data,savedAt}=await decodeBackup(source);
      if (id!==request) return;
      const p=data.profile;
      const hero=data.run?.classId ?? p.lastClass;
      get('backup-source').textContent=upload?'Incoming save':'Previous save';
      get('backup-summary').textContent=[
        new Date(savedAt).toLocaleString(),summary(data),
        ...(hero ? [HERO_CLASSES[hero].name+' best · '+(data.classBests[hero]??'—')] : []),
        'Overall best · '+(data.best||'—')+(data.bestClass?' · '+HERO_CLASSES[data.bestClass].name:''),
        companions[p.pet].name+' · '+p.forgeXp+' forge XP · '+p.scrap+' scrap',
        ...(data.run?.drops?.length && !data.run.shopRefreshed ? [data.run.drops.length+' unclaimed '+(data.run.drops.length===1?'drop':'drops')] : [])
      ].join('\n');
      get('backup-count').textContent='Inventory · '+Object.values(p.copies).reduce((a,b)=>a+b,0)+' items';
      const items=get('backup-items');
      items.parentElement.open=false;
      items.replaceChildren();
      for (const id of p.owned) {
        const item=catalog[id], level=p.enhancements[item.base];
        const row=document.createElement('li');
        row.textContent=tiers[item.tier].name+' '+item.name+(level?' +'+level:'')+' ×'+p.copies[id];
        items.append(row);
      }
      pending=source;
      status.textContent='';
      get('backup-options').hidden=true;
      get('backup-preview').hidden=false;
      close.textContent='Cancel';
      close.focus({preventScroll:true});
      modal.scrollTop=0;
    } catch (e) {
      if (id===request) status.textContent=e.message+' Nothing was replaced.';
    }
  }
  get('backup-import').addEventListener('click',()=>{ file.value=''; file.click(); });
  file.addEventListener('change',()=>{ if (file.files[0]) preview(file.files[0]); });
  get('backup-recover').addEventListener('click',()=>preview(null));
  confirm.addEventListener('click',async()=>{
    if (!pending || busy) return;
    busy=close.disabled=confirm.disabled=true;
    try {
      await replaceSave(localStorage,key,pending,expected);
      onReplace();
      location.reload();
    } catch (e) {
      busy=close.disabled=confirm.disabled=false;
      status.textContent=(e.name==='QuotaExceededError'?'Not enough browser storage.':'Could not restore. Reopen Save backups.')+' Current progress is unchanged.';
    }
  });
}
